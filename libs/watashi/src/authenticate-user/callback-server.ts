import { serveWeb } from "@r_masseater/local-rpc-server/web";
import { Deferred, Effect, Option, Record as Rec } from "effect";
import type { Scope } from "effect";
import { HttpEffect, HttpServerRequest, HttpServerResponse } from "effect/http";

import { WatashiFailed } from "#/errors.ts";

/**
 * @hime5 watashi.callback-server.callback
 * @internal
 */
export type Callback = Readonly<{
  redirectUri: string;
  code: Effect.Effect<string, WatashiFailed>;
}>;

/** @hime5 watashi.callback-server.base */
const BASE = "http://localhost";

/** @hime5 watashi.callback-server.callback-path */
const CALLBACK_PATH = "/callback";

/** @hime5 watashi.callback-server.not-found */
const NOT_FOUND = 404;

/** @hime5 watashi.callback-server.login-timeout */
const LOGIN_TIMEOUT = "10 minutes";

const loginFailed = (message: string): WatashiFailed =>
  WatashiFailed.make({ reason: "Login", message });

const respond =
  (expectedState: string, code: Deferred.Deferred<string, WatashiFailed>) =>
  (
    query: Readonly<Record<string, string>>,
  ): Effect.Effect<HttpServerResponse.HttpServerResponse> => {
    const failure = Rec.get(query, "error");
    const received = Rec.get(query, "code");
    if (Option.isSome(failure) || Option.isNone(received) || query["state"] !== expectedState) {
      const why = Option.getOrElse(failure, () => "state mismatch");
      return Deferred.fail(code, loginFailed(`authorization failed: ${why}`)).pipe(
        Effect.as(HttpServerResponse.text("ログインできませんでした。ターミナルを見てください。")),
      );
    }
    return Deferred.succeed(code, received.value).pipe(
      Effect.as(HttpServerResponse.text("ログインできました。このタブは閉じてかまいません。")),
    );
  };

const handlerOf = (
  expectedState: string,
  code: Deferred.Deferred<string, WatashiFailed>,
): Effect.Effect<
  HttpServerResponse.HttpServerResponse,
  never,
  HttpServerRequest.HttpServerRequest
> =>
  Effect.gen(function* handle() {
    const request = yield* HttpServerRequest.HttpServerRequest;
    const url = new URL(request.url, BASE);
    if (url.pathname !== CALLBACK_PATH) {
      return HttpServerResponse.empty({ status: NOT_FOUND });
    }
    return yield* respond(expectedState, code)(Rec.fromEntries(url.searchParams));
  });

/** @internal */
export const listenForCode = (expectedState: string): Effect.Effect<Callback, never, Scope.Scope> =>
  Effect.gen(function* listen() {
    const code = yield* Deferred.make<string, WatashiFailed>();
    const address = yield* handlerOf(expectedState, code).pipe(HttpEffect.toWebHandler, serveWeb);
    return {
      redirectUri: `${address.origin}${CALLBACK_PATH}`,
      code: Deferred.await(code).pipe(
        Effect.timeoutOrElse({
          duration: LOGIN_TIMEOUT,
          orElse: () => Effect.fail(loginFailed("login timed out")),
        }),
      ),
    };
  });

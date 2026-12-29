import { Array as Arr, Effect, Option, Predicate, Ref, String as Str, pipe } from "effect";
import { Hex } from "effect/encoding";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { expect, test } from "vite-plus/test";

import { fireRoutine, registerRoutine } from "./claude-routine.ts";

/** @hime5 repositories.claude-routine.test.key-bytes */
const KEY_BYTES = 32;

const randomKey = (): string => Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

/** @hime5 repositories.claude-routine.test.row */
const ROW = "claude_routine:scheduled-tasks";

/** @hime5 repositories.claude-routine.test.trigger */
const TRIGGER = "trig_01TestRoutine";

/** @hime5 repositories.claude-routine.test.token */
const TOKEN = `sk-ant-oat01-${randomKey()}`;

/** @hime5 repositories.claude-routine.test.fire-url */
const FIRE_URL = `https://api.anthropic.com/v1/claude_code/routines/${TRIGGER}/fire`;

/** @hime5 repositories.claude-routine.test.ok */
const OK = 200;

/** @hime5 repositories.claude-routine.test.forbidden */
const FORBIDDEN = 403;

/** @hime5 repositories.claude-routine.test.sent */
type Sent = Readonly<{
  url: string;
  authorization: string;
  version: string;
  carriesText: boolean;
}>;

/** @hime5 repositories.claude-routine.test.request-text */
const REQUEST_TEXT = "記事を直して";

/** @hime5 repositories.claude-routine.test.decoder */
const decoder = new TextDecoder();

const carriesText = (request: HttpClientRequest.HttpClientRequest): boolean =>
  pipe(
    request.body,
    Option.liftPredicate(Predicate.hasProperty("body")),
    Option.map(({ body }) => body),
    Option.filter(Predicate.isUint8Array),
    Option.exists((bytes) => Str.includes(REQUEST_TEXT)(decoder.decode(bytes))),
  );

const sentOf = (request: HttpClientRequest.HttpClientRequest): Sent => ({
  url: request.url,
  authorization: request.headers["authorization"] ?? "",
  version: request.headers["anthropic-version"] ?? "",
  carriesText: carriesText(request),
});

const responding =
  (sent: Ref.Ref<Sent[]>, status: number) =>
  (
    request: HttpClientRequest.HttpClientRequest,
  ): Effect.Effect<HttpClientResponse.HttpClientResponse> => {
    const response = HttpClientResponse.fromWeb(request, new Response("{}", { status }));
    return Ref.update(sent, Arr.append(sentOf(request))).pipe(Effect.as(response));
  };

const recording = (
  status: number,
): Effect.Effect<Readonly<{ client: HttpClient.HttpClient; sent: Ref.Ref<Sent[]> }>> =>
  Ref.make<Sent[]>([]).pipe(
    Effect.map((sent) => ({ sent, client: HttpClient.make(responding(sent, status)) })),
  );

test("登録したルーティンを封をして置き、押すと API に Bearer で本文なしの起動を送る", ({
  appStore,
}) =>
  Effect.runPromise(
    Effect.gen(function* registerAndFire() {
      const { env, rows } = appStore();
      const registered = yield* registerRoutine({
        env,
        routine: { triggerId: TRIGGER, token: TOKEN },
      });
      const { client, sent } = yield* recording(OK);
      const outcome = yield* fireRoutine(env).pipe(
        Effect.provideService(HttpClient.HttpClient, client),
      );

      expect(registered).toBe(true);
      expect(Option.exists(rows.get(ROW), (stored) => !Str.includes(TOKEN)(stored))).toBe(true);
      expect(outcome).toBe("fired");

      const requests = yield* Ref.get(sent);

      expect(requests).toStrictEqual([
        {
          url: FIRE_URL,
          authorization: `Bearer ${TOKEN}`,
          version: "2023-06-01",
          carriesText: false,
        },
      ]);
    }),
  ));

test("形の違うトークンは登録しない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* rejectMalformed() {
      const { env, rows } = appStore();
      const registered = yield* registerRoutine({
        env,
        routine: { triggerId: TRIGGER, token: "not-a-token" },
      });

      expect(registered).toBe(false);
      expect(Option.isNone(rows.get(ROW))).toBe(true);
    }),
  ));

test("未登録なら送らずに missing を返す", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* missing() {
      const { env } = appStore();
      const { client, sent } = yield* recording(OK);
      const outcome = yield* fireRoutine(env).pipe(
        Effect.provideService(HttpClient.HttpClient, client),
      );
      const requests = yield* Ref.get(sent);

      expect(outcome).toBe("missing");
      expect(requests).toStrictEqual([]);
    }),
  ));

test("API が拒んだら rejected を返す", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* rejected() {
      const { env } = appStore();
      yield* registerRoutine({ env, routine: { triggerId: TRIGGER, token: TOKEN } });
      const { client } = yield* recording(FORBIDDEN);
      const outcome = yield* fireRoutine(env).pipe(
        Effect.provideService(HttpClient.HttpClient, client),
      );

      expect(outcome).toBe("rejected");
    }),
  ));

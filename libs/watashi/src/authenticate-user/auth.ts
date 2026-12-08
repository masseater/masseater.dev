import { Effect, Option } from "effect";

import type { Credential } from "#/api/index.ts";
import type { Settings } from "#/config/index.ts";
import { WatashiFailed } from "#/errors.ts";
import type { Services } from "#/services.ts";

import { freshAccessToken } from "./credentials.ts";
import type { CredentialsError } from "./credentials.ts";

/** @hime5 watashi.auth.not-logged-in */
const notLoggedIn = WatashiFailed.make({
  reason: "NotLoggedIn",
  message:
    "ログインしていない。watashi login を実行するか、MCP_ACCESS_CLIENT_ID と MCP_ACCESS_CLIENT_SECRET を設定する。",
});

/** @internal */
export const credential = (
  current: Settings,
): Effect.Effect<Option.Option<Credential>, CredentialsError, Services> =>
  Option.match(current.service, {
    onSome: ({ id, secret }) => Effect.succeedSome<Credential>({ kind: "service", id, secret }),
    onNone: () =>
      freshAccessToken(current.home).pipe(
        Effect.map(Option.map((token): Credential => ({ kind: "bearer", token }))),
      ),
  });

/** @internal */
export const authorized = (
  current: Settings,
): Effect.Effect<Credential, CredentialsError | WatashiFailed, Services> =>
  credential(current).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => Effect.fail(notLoggedIn), onSome: Effect.succeed }),
    ),
  );

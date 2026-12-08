import { Effect, Option } from "effect";

import type { Credential } from "#/shared/api/index.ts";
import type { Settings } from "#/shared/config/index.ts";
import { WatashiFailed } from "#/shared/lib/errors.ts";
import type { Services } from "#/shared/lib/services.ts";

import { freshAccessToken } from "./credentials.ts";
import type { CredentialsError } from "./credentials.ts";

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

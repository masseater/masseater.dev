import { Effect, Option } from "effect";
import type { Redacted } from "effect";

import type { Settings } from "#/shared/config/index.ts";
import type { JsonError } from "#/shared/lib/errors.ts";
import { WatashiFailed } from "#/shared/lib/errors.ts";
import type { Services } from "#/shared/lib/services.ts";

import { freshAccessToken } from "./credentials.ts";
import type { CredentialsError } from "./credentials.ts";
import { pushToken } from "./push-token.ts";

const notLoggedIn = WatashiFailed.make({
  reason: "NotLoggedIn",
  message: "ログインしていない。watashi login を実行するか WATASHI_TOKEN を設定する。",
});

/** @internal */
export const authorization = (
  current: Settings,
): Effect.Effect<Option.Option<Redacted.Redacted>, CredentialsError, Services> =>
  Option.match(current.token, {
    onSome: Effect.succeedSome,
    onNone: () => freshAccessToken(current.home),
  });

/** @internal */
export const authorized = (
  current: Settings,
): Effect.Effect<Redacted.Redacted, CredentialsError | WatashiFailed, Services> =>
  authorization(current).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => Effect.fail(notLoggedIn), onSome: Effect.succeed }),
    ),
  );

/** @internal */
export const pushAuthorized = (
  current: Settings,
): Effect.Effect<Redacted.Redacted, CredentialsError | JsonError | WatashiFailed, Services> =>
  pushToken(current).pipe(
    Effect.flatMap(
      Option.match({ onNone: () => Effect.fail(notLoggedIn), onSome: Effect.succeed }),
    ),
  );

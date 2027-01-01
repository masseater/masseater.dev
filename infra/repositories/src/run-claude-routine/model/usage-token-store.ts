import { Effect, Option, Schema } from "effect";

import { readRow, readSealed, takeRow, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

import { AccountName, ClaudeToken } from "./routine-store.ts";

/** @hime5 repositories.usage-token-store.prefix */
const PREFIX = "claude_usage_token:";

/** @hime5 repositories.usage-token-store.registration */
const Registration = Schema.Struct({ account: AccountName, token: ClaudeToken });

const rowOf = (account: string): string => `${PREFIX}${account}`;

export const registerUsageToken = ({
  env,
  registration,
}: Readonly<{ env: AppStoreEnv; registration: unknown }>): Effect.Effect<boolean> =>
  Effect.gen(function* saveUsageToken() {
    const { account, token } = yield* Schema.decodeUnknownEffect(Registration)(registration);
    yield* writeSealed({ env, name: rowOf(account), plaintext: token });
    yield* Effect.logInfo("claude_usage_token.registered").pipe(Effect.annotateLogs({ account }));
    return true;
  }).pipe(
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_usage_token.register_rejected", cause).pipe(Effect.as(false)),
    ),
  );

export const readUsageToken = (
  env: AppStoreEnv,
  account: string,
): Effect.Effect<Option.Option<string>> =>
  readSealed({ env, name: rowOf(account) }).pipe(
    Effect.catchCause((cause) =>
      Effect.logError("claude_usage_token.unreadable", cause).pipe(
        Effect.as(Option.none<string>()),
      ),
    ),
  );

export const forgetUsageToken = (env: AppStoreEnv, account: string): Effect.Effect<void> =>
  readRow({ env, name: rowOf(account) }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeed(false),
        onSome: (expected) => takeRow({ env, name: rowOf(account), expected }),
      }),
    ),
    Effect.asVoid,
  );

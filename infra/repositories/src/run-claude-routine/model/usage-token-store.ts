import { Array as Arr, Effect, Option, Record as Rec, Schema } from "effect";

import { readSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import type { UsageTokensJson } from "#/measure-claude-usage/index.ts";

import { readReception } from "./reception.ts";
import { AccountName, ClaudeToken } from "./routine-store.ts";

/** @hime5 repositories.usage-token-store.prefix */
const PREFIX = "claude_usage_token:";

/** @hime5 repositories.usage-token-store.registration */
const Registration = Schema.Struct({ account: AccountName, token: ClaudeToken });

type UsageToken = (typeof UsageTokensJson.Type)[number];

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

const readToken = (env: AppStoreEnv, account: string): Effect.Effect<Option.Option<UsageToken>> =>
  readSealed({ env, name: rowOf(account) }).pipe(
    Effect.map(Option.map((token) => ({ account, token }))),
    Effect.catchCause((cause) =>
      Effect.logError("claude_usage_token.unreadable", cause).pipe(
        Effect.as(Option.none<UsageToken>()),
      ),
    ),
  );

export const readUsageTokens = (env: AppStoreEnv): Effect.Effect<readonly UsageToken[]> =>
  Effect.gen(function* readRegisteredTokens() {
    const { accounts } = yield* readReception(env);
    const tokens = yield* Effect.forEach(Rec.keys(accounts), (account) => readToken(env, account), {
      concurrency: 1,
    });
    return Arr.getSomes(tokens);
  });

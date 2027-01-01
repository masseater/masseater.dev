import { Effect, Option } from "effect";

import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { readUsage } from "#/measure-claude-usage/index.ts";
import type { Windows } from "#/measure-claude-usage/index.ts";
import {
  forgetUsageToken,
  readUsageToken,
  resumeWaiting,
  runSending,
  wakeRoute,
} from "#/run-claude-routine/index.ts";
import type { Desk, WakeEnv } from "#/run-claude-routine/index.ts";

/** @hime5 repositories.claude-desk.member */
const MEMBER = "claude";

/** @hime5 repositories.claude-desk.env */
export type ClaudeDeskEnv = GitHubAppEnv & QueuedEnv & WakeEnv;

/** @hime5 repositories.claude-desk.unread */
const UNREAD: typeof Windows.Type = { fiveHour: Option.none(), sevenDay: Option.none() };

const measure = (env: ClaudeDeskEnv, account: string): ReturnType<Desk["measure"]> =>
  Effect.gen(function* measureAccount() {
    const token = yield* readUsageToken(env, account);
    if (Option.isNone(token)) {
      yield* Effect.logWarning("claude_usage.no_token");
      return UNREAD;
    }
    const { isRefused, windows } = yield* Effect.promise(() => runSending(readUsage(token.value)));
    if (isRefused) {
      yield* Effect.logError("claude_usage.refused");
      yield* forgetUsageToken(env, account);
    }
    return windows;
  }).pipe(Effect.annotateLogs({ account }));

const deskOf = (env: ClaudeDeskEnv): Desk => ({
  env,
  measure: (account) => measure(env, account),
  hasUnread: Effect.promise(() => env.HOLON_REQUESTS.hasUnread(MEMBER)),
});

export const claudeRoute = ({
  request,
  env,
}: Readonly<{ request: Request; env: ClaudeDeskEnv }>): Option.Option<Effect.Effect<Response>> =>
  wakeRoute({ request, env, desk: deskOf(env) });

export const resumeClaude = (env: ClaudeDeskEnv): Effect.Effect<void> => resumeWaiting(deskOf(env));

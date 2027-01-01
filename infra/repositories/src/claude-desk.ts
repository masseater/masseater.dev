import { Effect, Option, pipe } from "effect";

import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { dispatchTask } from "#/mint-github-token/index.ts";
import { resumeWaiting, usageRoute, wakeRoute } from "#/run-claude-routine/index.ts";
import type { Desk, WakeEnv } from "#/run-claude-routine/index.ts";

/** @hime5 repositories.claude-desk.member */
const MEMBER = "claude";

/** @hime5 repositories.claude-desk.env */
export type ClaudeDeskEnv = GitHubAppEnv & QueuedEnv & WakeEnv;

const deskOf = (env: ClaudeDeskEnv): Desk => ({
  env,
  measure: Effect.promise(() => dispatchTask(env, "claude-usage")),
  hasUnread: Effect.promise(() => env.HOLON_REQUESTS.hasUnread(MEMBER)),
});

export const claudeRoute = ({
  request,
  env,
}: Readonly<{ request: Request; env: ClaudeDeskEnv }>): Option.Option<Effect.Effect<Response>> => {
  const input = { request, env, desk: deskOf(env) };
  return pipe(
    wakeRoute(input),
    Option.orElse(() => usageRoute(input)),
  );
};

export const resumeClaude = (env: ClaudeDeskEnv): Effect.Effect<void> => resumeWaiting(deskOf(env));

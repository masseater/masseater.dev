import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { dispatchWorkflow } from "#/mint-github-token/index.ts";
import { resumeWaiting, usageRoute, wakeRoute } from "#/run-claude-routine/index.ts";
import type { Desk, WakeEnv } from "#/run-claude-routine/index.ts";

/** @hime5 repositories.claude-desk.member */
const MEMBER = "claude";

const measuredBy = (account: string): Readonly<{ account: string; secret: string }> => ({
  account,
  secret: Str.replaceAll("-", "_")(account),
});

/** @hime5 repositories.claude-desk.env */
export type ClaudeDeskEnv = GitHubAppEnv & QueuedEnv & WakeEnv;

const deskOf = (env: ClaudeDeskEnv): Desk => ({
  env,
  measure: (accounts) =>
    Effect.promise(() =>
      dispatchWorkflow(env, {
        event: "claude-usage",
        payload: { accounts: pipe(accounts, Arr.map(measuredBy)) },
      }),
    ),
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

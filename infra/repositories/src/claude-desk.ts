import { Effect } from "effect";
import type { Option } from "effect";

import type { QueuedEnv } from "#/api/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { resumeWaiting, wakeRoute } from "#/run-claude-routine/index.ts";
import type { Desk, WakeEnv } from "#/run-claude-routine/index.ts";

/** @hime5 repositories.claude-desk.member */
const MEMBER = "claude";

/** @hime5 repositories.claude-desk.claude-meter-rpc */
export interface ClaudeMeterRpc {
  measure: (account: string) => Promise<void>;
}

/** @hime5 repositories.claude-desk.meters */
type Meters = Readonly<{ getByName: (account: string) => ClaudeMeterRpc }>;

/** @hime5 repositories.claude-desk.env */
export type ClaudeDeskEnv = GitHubAppEnv & QueuedEnv & WakeEnv & Readonly<{ CLAUDE_METER: Meters }>;

/** @internal */
export const deskOf = (env: ClaudeDeskEnv): Desk => ({
  env,
  measure: (accounts) =>
    Effect.forEach(
      accounts,
      (account) => Effect.promise(() => env.CLAUDE_METER.getByName(account).measure(account)),
      { concurrency: "unbounded", discard: true },
    ),
  hasUnread: Effect.promise(() => env.HOLON_REQUESTS.hasUnread(MEMBER)),
});

export const claudeRoute = ({
  request,
  env,
}: Readonly<{ request: Request; env: ClaudeDeskEnv }>): Option.Option<Effect.Effect<Response>> =>
  wakeRoute({ request, env, desk: deskOf(env) });

export const resumeClaude = (env: ClaudeDeskEnv): Effect.Effect<void> => resumeWaiting(deskOf(env));

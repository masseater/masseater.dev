import { Effect } from "effect";

import { sweepPendingLogins } from "#/access-oauth/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import { refreshJwks } from "#/credential/index.ts";
import type { GitHubAppEnv } from "#/credential/index.ts";
import { dispatchWorkflow } from "#/mint-github-token/index.ts";

export const hourlyJobs = (env: AppStoreEnv & GitHubAppEnv): Effect.Effect<void> =>
  Effect.andThen(
    refreshJwks(env),
    Effect.andThen(
      Effect.promise(() => dispatchWorkflow(env, { event: "exposure" })),
      sweepPendingLogins(env),
    ),
  );

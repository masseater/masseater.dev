import { Effect } from "effect";

import { sweepPendingLogins } from "#/access-oauth/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import { refreshJwks } from "#/credential/index.ts";
import type { GitHubAppEnv, JwksEnv } from "#/credential/index.ts";
import { dispatchExposure } from "#/mint-github-token/index.ts";

export const hourlyJobs = (env: AppStoreEnv & GitHubAppEnv & JwksEnv): Effect.Effect<void> =>
  Effect.andThen(
    refreshJwks(env.GITHUB_JWKS),
    Effect.andThen(
      Effect.promise(() => dispatchExposure(env)),
      sweepPendingLogins(env),
    ),
  );

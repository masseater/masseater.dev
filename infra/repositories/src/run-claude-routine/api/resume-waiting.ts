import { Effect } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";

import type { AppStoreEnv } from "#/api/index.ts";
import { resumeWake } from "#/run-claude-routine/model/index.ts";

export const resumeWaiting = (env: AppStoreEnv): Effect.Effect<void> =>
  resumeWake(env).pipe(
    Effect.provide(fetchHttpClient),
    Effect.catchCause((cause) => Effect.logError("claude_routine.resume_failed", cause)),
  );

import { Effect } from "effect";

import { resumeWake } from "#/run-claude-routine/model/index.ts";
import type { Desk } from "#/run-claude-routine/model/index.ts";

import { runSending } from "./run-sending.ts";

export const resumeWaiting = (desk: Desk): Effect.Effect<void> =>
  Effect.promise(() => runSending(resumeWake(desk))).pipe(
    Effect.catchCause((cause) => Effect.logError("claude_routine.resume_failed", cause)),
  );

import type { LocalizedText } from "@masseater.dev/plover";
import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { DateTime, Option, pipe } from "effect";

import { messages } from "#/config/index.ts";
import { jstMinute } from "#/model/index.ts";

/** @hime5 portal.schedule.runs.run-state */
export type RunState = "replied" | "taken" | "waiting";

/**
 * @hime5 portal.runs.run-labels
 * @stability experimental
 */
export const RUN_LABELS: Readonly<Record<RunState, () => LocalizedText>> = {
  replied: () => messages.text("runReplied"),
  taken: () => messages.text("runTaken"),
  waiting: () => messages.text("runWaiting"),
};

export const stateOf = (run: ScheduleRun): RunState =>
  pipe(
    Option.fromNullOr(run.repliedAt),
    Option.as<RunState>("replied"),
    Option.orElse(() => pipe(Option.fromNullOr(run.takenAt), Option.as<RunState>("taken"))),
    Option.getOrElse((): RunState => "waiting"),
  );

export const minuteOf = (at: number): string =>
  pipe(DateTime.makeUnsafe(at), DateTime.formatIso, jstMinute);

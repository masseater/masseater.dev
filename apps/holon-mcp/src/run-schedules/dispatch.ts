import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Clock, Cron, Duration, Effect, Iterable, Option, pipe } from "effect";

import { queueSlots } from "#/claude-request/index.ts";
import type { Dispatched, QueuedSlot, Services } from "#/claude-request/index.ts";
import { Schedules } from "#/config/index.ts";

import { cronOf, requestOf } from "./schedules.ts";
import type { Schedule } from "./schedules.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 holon-mcp.dispatch.lookback-minutes */
const LOOKBACK_MINUTES = 10;

/** @hime5 holon-mcp.dispatch.lookback */
const LOOKBACK = Duration.toMillis(Duration.minutes(LOOKBACK_MINUTES));

/** @hime5 holon-mcp.dispatch.sender */
const SENDER = "schedule";

/** @hime5 holon-mcp.dispatch.window */
type Window = Readonly<{ from: number; until: number }>;

const slotsIn =
  ({ from, until }: Window) =>
  (cron: Cron.Cron): readonly number[] =>
    pipe(
      Cron.sequence(cron, from),
      Iterable.map((date) => date.getTime()),
      Iterable.takeWhile((slot) => slot <= until),
      Arr.fromIterable,
    );

const slotRequestsOf =
  (now: number) =>
  (schedule: Schedule): readonly QueuedSlot[] => {
    const window = { from: now - LOOKBACK, until: now };
    const slots = pipe(cronOf(schedule), Option.map(slotsIn(window)), Option.getOrElse(Arr.empty));
    return pipe(
      slots,
      Arr.map((slot) => requestOf({ schedule, slot: Option.some(slot), sender: SENDER })),
    );
  };

/** @hime5 holon-mcp.dispatch.dispatch-schedules */
export const dispatchSchedules: Effect.Effect<Dispatched, UpstreamFailed, Services> = Effect.gen(
  function* dispatchSchedules() {
    const now = yield* Clock.currentTimeMillis;
    const schedules = yield* Schedules;
    const due = pipe(schedules, Arr.flatMap(slotRequestsOf(now)));
    return yield* queueSlots(due);
  },
);

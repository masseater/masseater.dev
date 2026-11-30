import type { UpstreamFailed } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Clock, Cron, Duration, Effect, Iterable, Option, pipe } from "effect";

import { queueSlots } from "#/entities/claude-request/index.ts";
import type { Dispatched, QueuedSlot, Services } from "#/entities/claude-request/index.ts";
import { SCHEDULES } from "#/shared/config/index.ts";

import { cronOf, requestOf } from "./schedules.ts";
import type { Schedule } from "./schedules.ts";

const LOOKBACK_MINUTES = 10;
const LOOKBACK = Duration.toMillis(Duration.minutes(LOOKBACK_MINUTES));
const SENDER = "schedule";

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

export const dispatchSchedules: Effect.Effect<Dispatched, UpstreamFailed, Services> = Effect.gen(
  function* dispatchSchedules() {
    const now = yield* Clock.currentTimeMillis;
    const due = pipe(SCHEDULES, Arr.flatMap(slotRequestsOf(now)));
    return yield* queueSlots(due);
  },
);

import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { TestClock } from "effect/testing";
import { beforeEach } from "vite-plus/test";

import type { QueuedSlot } from "#/claude-request/index.ts";
import {
  lastScheduleRuns,
  provideRequests,
  queueSlots,
  scheduleRuns,
} from "#/claude-request/index.ts";

import { bindings, resetDatabase, value, wakes } from "./tools.test.support.ts";

beforeEach(() => {
  wakes.outcome = "fired";
  wakes.count = 0;
  wakes.projects = [];
  return Effect.runPromise(resetDatabase);
});

/** @hime5 holon-mcp.mcp.schedule-queue.test.minute */
const MINUTE = 60_000;

/** @hime5 holon-mcp.mcp.schedule-queue.test.slot */
const SLOT = 1_795_957_200_000;

/** @hime5 holon-mcp.mcp.schedule-queue.test.one */
const ONE = 1;

/** @hime5 holon-mcp.mcp.schedule-queue.test.nothing */
const NOTHING = 0;

/** @hime5 holon-mcp.mcp.schedule-queue.test.twice */
const TWICE = 2;

/** @hime5 holon-mcp.mcp.schedule-queue.test.unanswered */
const UNANSWERED = Option.getOrNull(Option.none());

/** @hime5 holon-mcp.mcp.schedule-queue.test.queued-slot */
const slot: QueuedSlot = {
  text: "定期タスク「メモリ整理」(memory-tidy)",
  sender: "schedule",
  project: Option.getOrNull(Option.none()),
  scheduleId: "memory-tidy",
  slot: SLOT,
};

/** @hime5 holon-mcp.schedule-queue.test.row */
const Row = Schema.Struct({
  scheduleId: Schema.NullOr(Schema.String),
  slot: Schema.NullOr(Schema.Int),
  sender: Schema.String,
});

const decodeRows = Schema.decodeUnknownEffect(Schema.Struct({ requests: Schema.Array(Row) }));

/** @hime5 holon-mcp.mcp.schedule-queue.test.take */
const take = value("claude-code")("take_claude_requests")({}).pipe(
  Effect.flatMap(decodeRows),
  Effect.map(({ requests }) => requests),
  Effect.orDie,
);

const queueSlotsAt =
  (slots: readonly QueuedSlot[]) =>
  (at: number): Effect.Effect<Readonly<{ queued: number; woken: readonly string[] }>> =>
    TestClock.setTime(at).pipe(
      Effect.andThen(bindings),
      Effect.flatMap((found) => queueSlots(slots).pipe(provideRequests(found))),
      Effect.orDie,
    );

const queueAt = queueSlotsAt([slot]);

/** @hime5 holon-mcp.mcp.schedule-queue.test.minutes-per-hour */
const MINUTES_PER_HOUR = 60;

/** @hime5 holon-mcp.mcp.schedule-queue.test.hour */
const HOUR = MINUTES_PER_HOUR * MINUTE;

/** @hime5 holon-mcp.mcp.schedule-queue.test.hours-between-slots */
const HOURS_BETWEEN_SLOTS = 6;

/** @hime5 holon-mcp.mcp.schedule-queue.test.later */
const LATER = SLOT + HOURS_BETWEEN_SLOTS * HOUR;

/** @hime5 holon-mcp.mcp.schedule-queue.test.later-queued-slot */
const later: QueuedSlot = { ...slot, slot: LATER };

/** @hime5 holon-mcp.mcp.schedule-queue.test.other */
const other: QueuedSlot = { ...slot, scheduleId: "push-idle-threads", text: "定期タスク" };

it.effect("同じ枠は 1 度だけ積み、起こしたプロジェクトは 60 分は起こし直さない", () =>
  Effect.gen(function* queued() {
    const first = yield* queueAt(SLOT + MINUTE);
    const second = yield* queueAt(SLOT + MINUTE + MINUTE);
    const taken = yield* take;

    expect([first.queued, second.queued, second.woken]).toStrictEqual([ONE, NOTHING, []]);
    expect(taken).toStrictEqual([{ scheduleId: "memory-tidy", slot: SLOT, sender: "schedule" }]);
    expect(wakes.count).toBe(ONE);
  }),
);

it.effect("定期タスクの実行の記録を、定義ごとの最新と定義ひとつ分で返す", () =>
  Effect.gen(function* runs() {
    yield* queueAt(SLOT + MINUTE);
    const found = yield* bindings;
    const latest = yield* lastScheduleRuns.pipe(provideRequests(found), Effect.orDie);
    const ofOne = yield* scheduleRuns("memory-tidy").pipe(provideRequests(found), Effect.orDie);
    const ofNone = yield* scheduleRuns("nothing").pipe(provideRequests(found), Effect.orDie);

    expect(latest).toMatchObject([{ scheduleId: "memory-tidy", slot: SLOT }]);
    expect(ofOne).toMatchObject([{ scheduleId: "memory-tidy", slot: SLOT }]);
    expect(ofNone).toStrictEqual([]);
  }),
);

it.effect("起こしてから 60 分たっても取られていなければ、もう 1 度起こす", () =>
  Effect.gen(function* rewoken() {
    yield* queueAt(SLOT + MINUTE);
    const soon = yield* queueAt(SLOT + HOUR);
    const late = yield* queueAt(SLOT + HOUR + MINUTE + MINUTE);

    expect([soon.woken, late.woken]).toStrictEqual([[], ["-:fired"]]);
    expect(wakes.count).toBe(TWICE);
  }),
);

/** @hime5 holon-mcp.mcp.schedule-queue.test.latest */
const LATEST = LATER + HOURS_BETWEEN_SLOTS * HOUR;

/** @hime5 holon-mcp.mcp.schedule-queue.test.latest-queued-slot */
const latest: QueuedSlot = { ...slot, slot: LATEST };

it.effect("溜まった 3 回は、新しい回を積んだときに最新の 1 回だけを残し、古い回を閉じる", () =>
  Effect.gen(function* collapsed() {
    yield* queueAt(SLOT + MINUTE);
    yield* queueSlotsAt([later, other])(LATER + MINUTE);
    yield* queueSlotsAt([latest])(LATEST + MINUTE);
    const taken = yield* take;
    const found = yield* bindings;
    const ofOne = yield* scheduleRuns("memory-tidy").pipe(provideRequests(found), Effect.orDie);

    expect(taken).toStrictEqual([
      { scheduleId: "push-idle-threads", slot: SLOT, sender: "schedule" },
      { scheduleId: "memory-tidy", slot: LATEST, sender: "schedule" },
    ]);

    const closed = pipe(
      ofOne,
      Arr.map(({ slot: at, reply }) => ({ at, closed: reply !== UNANSWERED })),
    );

    expect(closed).toStrictEqual([
      { at: LATEST, closed: false },
      { at: LATER, closed: true },
      { at: SLOT, closed: true },
    ]);
  }),
);

it.effect(
  "起こした取り込みが依頼を取るまでは、新しい枠が来ても起こさず、取った後の枠では起こす",
  () =>
    Effect.gen(function* oneAtATime() {
      yield* queueAt(SLOT + MINUTE);
      const before = yield* queueSlotsAt([other])(SLOT + MINUTE + MINUTE);
      yield* take;
      const after = yield* queueSlotsAt([later])(LATER + MINUTE);

      expect([before.woken, after.woken]).toStrictEqual([[], ["-:fired"]]);
      expect(wakes.count).toBe(TWICE);
    }),
);

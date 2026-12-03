import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { TestClock } from "effect/testing";
import { beforeEach } from "vite-plus/test";

import type { QueuedSlot } from "#/entities/claude-request/index.ts";
import {
  lastScheduleRuns,
  provideRequests,
  queueSlots,
  scheduleRuns,
} from "#/entities/claude-request/index.ts";

import { bindings, resetDatabase, value, wakes } from "./tools.test.support.ts";

beforeEach(() => {
  wakes.outcome = "fired";
  wakes.count = 0;
  wakes.projects = [];
  return Effect.runPromise(resetDatabase);
});

const MINUTE = 60_000;

const SLOT = 1_795_957_200_000;

const ONE = 1;

const NOTHING = 0;

const TWICE = 2;

const UNANSWERED = Option.getOrNull(Option.none());

const slot: QueuedSlot = {
  text: "定期タスク「メモリ整理」(memory-tidy)",
  sender: "schedule",
  project: Option.getOrNull(Option.none()),
  scheduleId: "memory-tidy",
  slot: SLOT,
};

const Row = Schema.Struct({
  scheduleId: Schema.NullOr(Schema.String),
  slot: Schema.NullOr(Schema.Int),
  sender: Schema.String,
});

const decodeRows = Schema.decodeUnknownEffect(Schema.Struct({ requests: Schema.Array(Row) }));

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

const MINUTES_PER_HOUR = 60;

const HOUR = MINUTES_PER_HOUR * MINUTE;

const HOURS_BETWEEN_SLOTS = 6;

const LATER = SLOT + HOURS_BETWEEN_SLOTS * HOUR;

const later: QueuedSlot = { ...slot, slot: LATER };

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

const LATEST = LATER + HOURS_BETWEEN_SLOTS * HOUR;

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

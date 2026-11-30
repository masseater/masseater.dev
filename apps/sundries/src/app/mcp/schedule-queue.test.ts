import { expect, it } from "@effect/vitest";
import type { QueuedSlot } from "@masseater.dev/exposure-protocol/claude-requests";
import { Effect, Option, Schema } from "effect";
import { TestClock } from "effect/testing";
import { afterAll, beforeEach } from "vite-plus/test";

import {
  lastScheduleRuns,
  provideRequests,
  queueSlots,
  scheduleRuns,
} from "#/features/request-claude/index.ts";

import {
  bindings,
  closeDatabase,
  resetDatabase,
  value,
  wakes,
} from "./claude-request-tools.test.support.ts";

beforeEach(() => {
  wakes.outcome = "fired";
  wakes.count = 0;
  wakes.projects = [];
  return Effect.runPromise(resetDatabase);
});
afterAll(() => Effect.runPromise(closeDatabase));

const MINUTE = 60_000;

const SLOT = 1_795_957_200_000;

const ONE = 1;

const NOTHING = 0;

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

const queueAt = (
  at: number,
): Effect.Effect<Readonly<{ queued: number; woken: readonly string[] }>> =>
  TestClock.setTime(at).pipe(
    Effect.andThen(bindings),
    Effect.flatMap((found) => queueSlots([slot]).pipe(provideRequests(found))),
    Effect.orDie,
  );

it.effect("同じ枠は 1 度だけ積み、起こしたプロジェクトは 10 分は起こし直さない", () =>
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

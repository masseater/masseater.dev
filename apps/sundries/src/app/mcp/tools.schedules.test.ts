import { expect, it } from "@effect/vitest";
import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import { Array as Arr, Cron, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";
import { afterAll, beforeEach } from "vite-plus/test";

import {
  dispatchSchedules,
  provideRequests,
  scheduleDetail,
} from "#/features/request-claude/index.ts";
import { SCHEDULES } from "#/shared/config/index.ts";

import {
  bindings,
  call,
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

const OWNER = "claude-code";

const MINUTE = 60_000;

const ONE = 1;

const NOTHING = 0;

const MEMORY_TIDY = "memory-tidy";

const STOPPED = "smoke-test";

const FIRST_HOUR = 3;

const EVERY = 6;

const RUNS_PER_DAY = 4;

const TOKYO_HOURS_OF_MEMORY_TIDY = Arr.makeBy(RUNS_PER_DAY, (index) => FIRST_HOUR + index * EVERY);

const definition = (id: string): (typeof SCHEDULES)[number] =>
  pipe(
    SCHEDULES,
    Arr.findFirst((schedule) => schedule.id === id),
    Option.getOrThrow,
  );

const Row = Schema.Struct({
  id: Schema.Int,
  text: Schema.String,
  sender: Schema.String,
  project: Schema.NullOr(Schema.String),
  scheduleId: Schema.NullOr(Schema.String),
  slot: Schema.NullOr(Schema.Int),
});

type Request = typeof Row.Type;

const decodeRows = Schema.decodeUnknownEffect(Schema.Struct({ requests: Schema.Array(Row) }));

const View = Schema.Struct({
  id: Schema.String,
  enabled: Schema.Boolean,
  timezone: Schema.String,
  nextRun: Schema.NullOr(Schema.Int),
});

const decodeViews = Schema.decodeUnknownEffect(Schema.Struct({ schedules: Schema.Array(View) }));

const owner = value(OWNER);

const tryAs = call(OWNER);

const take: Effect.Effect<readonly Request[]> = owner("take_claude_requests")({}).pipe(
  Effect.flatMap(decodeRows),
  Effect.map(({ requests }) => requests),
  Effect.orDie,
);

type Dispatched = Readonly<{ queued: number; woken: readonly string[] }>;

const dispatch: Effect.Effect<Dispatched> = bindings.pipe(
  Effect.flatMap((found) => dispatchSchedules.pipe(provideRequests(found))),
  Effect.orDie,
);

const views = owner("list_schedules")({}).pipe(
  Effect.flatMap(decodeViews),
  Effect.map(({ schedules }) => schedules),
  Effect.orDie,
);

const tokyoHourOf = (at: number): number =>
  DateTime.getPart(DateTime.setZoneNamedUnsafe(DateTime.makeUnsafe(at), "Asia/Tokyo"), "hour");

const memoryTidy = definition(MEMORY_TIDY);

const nextSlot = Cron.next(Cron.parseUnsafe(memoryTidy.cron, memoryTidy.timezone)).getTime();

it.effect("一覧は定義をそのまま返し、止めた定義だけが次の実行時刻を持たない", () =>
  Effect.gen(function* listed() {
    const found = yield* views;
    const stopped = pipe(
      found,
      Arr.filter(({ nextRun }) => nextRun === null),
      Arr.map(({ id }) => id),
    );
    const idsOf = Arr.map(({ id }: Readonly<{ id: string }>) => id);
    expect(idsOf(found)).toStrictEqual(idsOf(SCHEDULES));
    expect(stopped).toStrictEqual([STOPPED]);
  }),
);

it.effect("次の実行時刻は、定義の時間帯で読んだ cron になる", () =>
  Effect.gen(function* zoned() {
    const found = yield* views;
    const next = pipe(
      found,
      Arr.findFirst(({ id }) => id === MEMORY_TIDY),
      Option.flatMap(({ nextRun }) => Option.fromNullishOr(nextRun)),
      Option.map(tokyoHourOf),
      Option.getOrThrow,
    );
    expect(TOKYO_HOURS_OF_MEMORY_TIDY).toContain(next);
  }),
);

it.effect("send_to_claude に定義の id を渡すと、その定義の依頼をいま積む", () =>
  Effect.gen(function* runNow() {
    yield* owner("send_to_claude")({ schedule: MEMORY_TIDY });
    const taken = yield* take;
    expect(taken).toMatchObject([{ scheduleId: MEMORY_TIDY, sender: OWNER }]);
    expect(
      pipe(
        taken,
        Arr.every(({ text }) => Str.includes(memoryTidy.prompt)(text)),
      ),
    ).toBe(true);
    expect(wakes.count).toBe(ONE);
  }),
);

it.effect("text と schedule は片方だけ受け付け、無い定義は受け付けない", () =>
  Effect.gen(function* exclusive() {
    const both = yield* tryAs("send_to_claude")({ text: "a", schedule: MEMORY_TIDY });
    const neither = yield* tryAs("send_to_claude")({});
    const missing = yield* tryAs("send_to_claude")({ schedule: "nothing" });
    expect([both.isError, neither.isError, missing.isError]).toStrictEqual([true, true, true]);
  }),
);

const dispatchAt = (at: number): Effect.Effect<Dispatched> =>
  TestClock.setTime(at).pipe(Effect.andThen(dispatch));

it.effect(
  "毎分の配りは時刻の来た枠を 1 度だけ積み、起こしたプロジェクトは 10 分は起こし直さない",
  () =>
    Effect.gen(function* dispatched() {
      const first = yield* dispatchAt(nextSlot + MINUTE);
      const second = yield* dispatchAt(nextSlot + MINUTE + MINUTE);
      const taken = yield* take;
      expect([first.queued, second.queued, second.woken]).toStrictEqual([ONE, NOTHING, []]);
      expect(taken).toMatchObject([
        { scheduleId: MEMORY_TIDY, slot: nextSlot, sender: "schedule" },
      ]);
      expect(wakes.count).toBe(ONE);
    }),
);

const detailOf = (id: string): Effect.Effect<Option.Option<ScheduleDetail>> =>
  bindings.pipe(
    Effect.flatMap((found) => scheduleDetail(id).pipe(provideRequests(found))),
    Effect.orDie,
  );

const MEMORY_TIDY_TIMES = ["03:09", "09:09", "15:09", "21:09"];

const UPCOMING = 3;

it.effect("詳細は、1 日の実行時刻と次の 3 回と、これまでの実行の記録を返す", () =>
  Effect.gen(function* detailed() {
    yield* dispatchAt(nextSlot + MINUTE);
    const found = yield* detailOf(MEMORY_TIDY);
    const view = Option.getOrThrow(found);
    expect(view.times).toStrictEqual(MEMORY_TIDY_TIMES);
    expect(view.nextRuns).toHaveLength(UPCOMING);
    expect(view.runs).toMatchObject([{ slot: nextSlot }]);
  }),
);

it.effect("無い定義の詳細は返さない", () =>
  Effect.gen(function* missing() {
    const found = yield* detailOf("nothing");
    expect(Option.isNone(found)).toBe(true);
  }),
);

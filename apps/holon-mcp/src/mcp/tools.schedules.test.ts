import { expect, it } from "@effect/vitest";
import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import { Array as Arr, Cron, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";
import { beforeEach } from "vite-plus/test";

import { provideRequests } from "#/claude-request/index.ts";
import type { Services } from "#/claude-request/index.ts";
import { SCHEDULES } from "#/config/index.ts";
import { dispatchSchedules, scheduleDetail } from "#/run-schedules/index.ts";

import { bindings, resetDatabase, toolValue } from "./tools.test.support.ts";

beforeEach(() => Effect.runPromise(resetDatabase));

const provided = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Services>,
): Effect.Effect<Value> =>
  bindings.pipe(
    Effect.flatMap((found) => effect.pipe(provideRequests(found))),
    Effect.orDie,
  );

/** @hime5 holon-mcp.tools.schedules.test.queued */
const Queued = Schema.Struct({
  scheduleId: Schema.NullOr(Schema.String),
  slot: Schema.NullOr(Schema.Int),
  sender: Schema.String,
  text: Schema.String,
});

const decodeQueued = Schema.decodeUnknownEffect(Schema.Struct({ requests: Schema.Array(Queued) }));

const queuedOf = (id: string): Effect.Effect<readonly (typeof Queued.Type)[]> =>
  toolValue("take_claude_requests").pipe(
    Effect.flatMap(decodeQueued),
    Effect.map(({ requests }) =>
      pipe(
        requests,
        Arr.filter(({ scheduleId }) => scheduleId === id),
      ),
    ),
    Effect.orDie,
  );

/** @hime5 holon-mcp.mcp.tools.schedules.test.minute */
const MINUTE = 60_000;

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check */
const DAILY_CHECK = "daily-check";

/** @hime5 holon-mcp.mcp.tools.schedules.test.tokyo-hour-of-daily-check */
const TOKYO_HOUR_OF_DAILY_CHECK = 14;

const definition = (id: string): (typeof SCHEDULES)[number] =>
  pipe(
    SCHEDULES,
    Arr.findFirst((schedule) => schedule.id === id),
    Option.getOrThrow,
  );

/** @hime5 holon-mcp.tools.schedules.test.view */
const View = Schema.Struct({
  id: Schema.String,
  timezone: Schema.String,
  nextRun: Schema.NullOr(Schema.Int),
});

const decodeViews = Schema.decodeUnknownEffect(Schema.Struct({ schedules: Schema.Array(View) }));

/** @hime5 holon-mcp.mcp.tools.schedules.test.views */
const views = toolValue("list_schedules").pipe(
  Effect.flatMap(decodeViews),
  Effect.map(({ schedules }) => schedules),
  Effect.orDie,
);

const tokyoHourOf = (at: number): number =>
  DateTime.makeUnsafe(at).pipe(DateTime.setZoneNamedUnsafe("Asia/Tokyo"), DateTime.getPart("hour"));

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check-definition */
const dailyCheck = definition(DAILY_CHECK);

/** @hime5 holon-mcp.mcp.tools.schedules.test.next-slot */
const nextSlot = Cron.next(Cron.parseUnsafe(dailyCheck.cron, dailyCheck.timezone)).getTime();

it.effect("一覧は定義をそのまま返し、すべての定義が次の実行時刻を持つ", () =>
  Effect.gen(function* listed() {
    const found = yield* views;
    const idsOf = Arr.map(({ id }: Readonly<{ id: string }>) => id);

    expect(idsOf(found)).toStrictEqual(idsOf(SCHEDULES));
    expect(
      pipe(
        found,
        Arr.every(({ nextRun }) => nextRun !== null),
      ),
    ).toBe(true);
  }),
);

it.effect("次の実行時刻は、定義の時間帯で読んだ cron になる", () =>
  Effect.gen(function* zoned() {
    const found = yield* views;
    const next = pipe(
      found,
      Arr.findFirst(({ id }) => id === DAILY_CHECK),
      Option.flatMap(({ nextRun }) => Option.fromNullishOr(nextRun)),
      Option.map(tokyoHourOf),
      Option.getOrThrow,
    );

    expect(next).toBe(TOKYO_HOUR_OF_DAILY_CHECK);
  }),
);

const dispatchAt = (at: number): Effect.Effect<unknown> =>
  TestClock.setTime(at).pipe(Effect.andThen(provided(dispatchSchedules)));

it.effect("毎分の配りは、直近 10 分に時刻の来た枠を定義の指示文とともに渡す", () =>
  Effect.gen(function* dispatched() {
    yield* dispatchAt(nextSlot + MINUTE);
    const mine = yield* queuedOf(DAILY_CHECK);

    expect(mine).toMatchObject([{ scheduleId: DAILY_CHECK, slot: nextSlot, sender: "schedule" }]);
    expect(
      pipe(
        mine,
        Arr.every(({ text }) => Str.includes(dailyCheck.prompt)(text)),
      ),
    ).toBe(true);
  }),
);

const detailOf = (id: string): Effect.Effect<Option.Option<ScheduleDetail>> =>
  provided(scheduleDetail(id));

/** @hime5 holon-mcp.mcp.tools.schedules.test.daily-check-times */
const DAILY_CHECK_TIMES = ["14:10"];

/** @hime5 holon-mcp.mcp.tools.schedules.test.upcoming */
const UPCOMING = 3;

it.effect("詳細は、1 日の実行時刻と次の 3 回と、これまでの実行の記録を返す", () =>
  Effect.gen(function* detailed() {
    yield* dispatchAt(nextSlot + MINUTE);
    const found = yield* detailOf(DAILY_CHECK);
    const view = Option.getOrThrow(found);

    expect(view.times).toStrictEqual(DAILY_CHECK_TIMES);
    expect(view.nextRuns).toHaveLength(UPCOMING);
    expect(view.runs).toMatchObject([{ slot: nextSlot }]);
    expect(view.lastRun).toMatchObject({ slot: nextSlot });
  }),
);

it.effect("無い定義の詳細は返さない", () =>
  Effect.gen(function* missing() {
    const found = yield* detailOf("nothing");

    expect(Option.isNone(found)).toBe(true);
  }),
);

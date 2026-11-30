import { expect, it } from "@effect/vitest";
import type { ScheduleDetail } from "@masseater.dev/portal-protocol";
import { Array as Arr, Cron, DateTime, Effect, Option, Schema, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";
import { beforeEach } from "vite-plus/test";

import { provideRequests } from "#/entities/claude-request/index.ts";
import type { Services } from "#/entities/claude-request/index.ts";
import { dispatchSchedules, scheduleDetail } from "#/features/run-schedules/index.ts";
import { SCHEDULES } from "#/shared/config/index.ts";

import { bindings, resetDatabase, toolValue } from "./tools.test.support.ts";

beforeEach(() => Effect.runPromise(resetDatabase));

const provided = <Value, Failure>(
  effect: Effect.Effect<Value, Failure, Services>,
): Effect.Effect<Value> =>
  bindings.pipe(
    Effect.flatMap((found) => effect.pipe(provideRequests(found))),
    Effect.orDie,
  );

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

const MINUTE = 60_000;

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

const View = Schema.Struct({
  id: Schema.String,
  enabled: Schema.Boolean,
  timezone: Schema.String,
  nextRun: Schema.NullOr(Schema.Int),
});

const decodeViews = Schema.decodeUnknownEffect(Schema.Struct({ schedules: Schema.Array(View) }));

const views = toolValue("list_schedules").pipe(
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

const dispatchAt = (at: number): Effect.Effect<unknown> =>
  TestClock.setTime(at).pipe(Effect.andThen(provided(dispatchSchedules)));

it.effect("毎分の配りは、直近 10 分に時刻の来た枠を定義の指示文とともに渡す", () =>
  Effect.gen(function* dispatched() {
    yield* dispatchAt(nextSlot + MINUTE);
    const mine = yield* queuedOf(MEMORY_TIDY);
    expect(mine).toMatchObject([{ scheduleId: MEMORY_TIDY, slot: nextSlot, sender: "schedule" }]);
    expect(
      pipe(
        mine,
        Arr.every(({ text }) => Str.includes(memoryTidy.prompt)(text)),
      ),
    ).toBe(true);
  }),
);

it.effect("止めた定義の枠は渡さない", () =>
  Effect.gen(function* skipped() {
    const stopped = definition(STOPPED);
    const slot = Cron.next(Cron.parseUnsafe(stopped.cron, stopped.timezone)).getTime();
    yield* dispatchAt(slot + MINUTE);
    const queued = yield* queuedOf(STOPPED);
    expect(queued).toStrictEqual([]);
  }),
);

const detailOf = (id: string): Effect.Effect<Option.Option<ScheduleDetail>> =>
  provided(scheduleDetail(id));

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
    expect(view.lastRun).toMatchObject({ slot: nextSlot });
  }),
);

it.effect("無い定義の詳細は返さない", () =>
  Effect.gen(function* missing() {
    const found = yield* detailOf("nothing");
    expect(Option.isNone(found)).toBe(true);
  }),
);

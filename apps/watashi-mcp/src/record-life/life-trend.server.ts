import { Array as Arr, Effect, Option, Record as Rec, Result, pipe } from "effect";

import type { InvalidRecord, StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { invalid, dayRangeOf, parseTime, storedOf, LIFE_BUCKET } from "#/life-record/index.ts";
import type { LifeTrendValue } from "#/life-record/index.ts";

import { loadStatsData } from "./stats/index.server.ts";
import { previousPeriod, computeStats } from "./stats/index.ts";
import type { Period, MetricStats, StatsData } from "./stats/index.ts";

/** @hime5 watashi-mcp.life-trend.server.count-prefix */
const COUNT_PREFIX = "count:";

/** @hime5 watashi-mcp.life-trend.server.names-separator */
const NAMES_SEPARATOR = ", ";

/** @hime5 watashi-mcp.life-trend.server.no-names */
const NO_NAMES = "none";

const listed = (names: readonly string[]): string =>
  Arr.match(names, {
    onEmpty: () => NO_NAMES,
    onNonEmpty: Arr.join(NAMES_SEPARATOR),
  });

const dayRange = (input: string): Effect.Effect<Period, StoreFailure, Database> =>
  pipe(
    parseTime(input),
    Result.map((time) => dayRangeOf(storedOf(time))),
    Result.map((range) => ({ from: range.start, to: range.end })),
    Result.mapError(invalid),
    Effect.fromResult,
  );

const periodOf = ({
  from,
  to,
}: Readonly<{ from: string; to: string }>): Effect.Effect<Period, StoreFailure, Database> =>
  Effect.all({ start: dayRange(from), end: dayRange(to) }, { concurrency: 1 }).pipe(
    Effect.map(({ start, end }) => ({ from: start.from, to: end.to })),
  );

const kindsOf = (data: StatsData): readonly string[] =>
  pipe(
    data.events,
    Arr.map((event) => event.kind),
    Arr.dedupe,
  );

const resolved =
  (data: StatsData) =>
  (name: string): Effect.Effect<string, InvalidRecord> => {
    if (Rec.has(data.aggregates, name)) {
      return Effect.succeed(name);
    }
    if (pipe(kindsOf(data), Arr.contains(name))) {
      return Effect.succeed(`${COUNT_PREFIX}${name}`);
    }
    const metrics = listed(Rec.keys(data.aggregates));
    const kinds = listed(kindsOf(data));
    return Effect.fail(
      invalid(
        `${name} is not a metric or an event kind. Metrics: ${metrics}. Event kinds, counted per period: ${kinds}.`,
      ),
    );
  };

const firstOf = (stats: readonly MetricStats[]): Effect.Effect<MetricStats> =>
  Effect.fromOption(Arr.head(stats)).pipe(Effect.orDie);

export const lifeTrend = Effect.fn(function* lifeTrend(
  input: LifeTrendValue,
): Effect.fn.Return<MetricStats, StoreFailure, Database> {
  const data = yield* loadStatsData;
  const metric = yield* resolved(data)(input.metric);
  const period = yield* periodOf(input);
  const stats = computeStats({
    metrics: [metric],
    period,
    bucket: input.bucket ?? LIFE_BUCKET.none,
    compare: Option.some(previousPeriod(period)),
  })(data);
  const first = yield* firstOf(stats);
  return { ...first, metric: input.metric };
});

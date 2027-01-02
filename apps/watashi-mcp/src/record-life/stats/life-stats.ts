import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import type { Aggregate } from "#/life-record/index.ts";
import { LIFE_BUCKET } from "#/life-record/index.ts";

import { daysBetween } from "./life-calendar.ts";
import type { Period } from "./life-calendar.ts";
import { aggregateFor, parseSpec, summarize } from "./life-daily.ts";
import type { Daily, StatEvent, Summary } from "./life-daily.ts";
import { bucketsOf, dailyFor, optional } from "./life-groups.ts";
import type { Bucket, BucketValue, Measured, StatsData } from "./life-groups.ts";

/** @hime5 watashi-mcp.life-record.life-stats.stats-request */
export type StatsRequest = Readonly<{
  metrics: readonly string[];
  period: Period;
  bucket: Bucket;
  compare: Option.Option<Period>;
}>;

/** @hime5 watashi-mcp.life-record.life-stats.metric-stats */
export type MetricStats = Summary &
  Readonly<{
    metric: string;
    aggregate: Aggregate;
    daysWithAnyRecord: number;
    firstRecord?: string;
    buckets?: readonly BucketValue[];
    compare?: Summary & Period;
  }>;

const anyRecordDays = (data: StatsData, days: readonly string[]): number => {
  const logged = pipe(
    data.events,
    Arr.groupBy((event: StatEvent) => event.day),
  );
  return pipe(
    days,
    Arr.filter((day) => Rec.has(logged, day)),
    Arr.length,
  );
};

const firstRecordOf = (daily: Daily): Option.Option<string> =>
  pipe(
    Rec.keys(daily),
    Arr.sortWith((day: string) => day, Str.Order),
    Arr.head,
  );

const nonEmpty = <Value>(values: readonly Value[]): Option.Option<readonly Value[]> =>
  Option.liftPredicate(values, Arr.isReadonlyArrayNonEmpty);

const bucketsOption = (
  bucket: Bucket,
  measured: Measured,
  days: readonly string[],
): Option.Option<readonly BucketValue[]> =>
  pipe(
    Option.liftPredicate(bucket, (value) => value !== LIFE_BUCKET.none),
    Option.map(bucketsOf({ measured, days })),
    Option.flatMap(nonEmpty),
  );

const compareOf =
  (measured: Measured) =>
  (period: Period): Summary & Period => ({
    ...period,
    ...summarize(measured)(daysBetween(period)),
  });

const compareOption = (
  compare: Option.Option<Period>,
  measured: Measured,
): Option.Option<Summary & Period> => pipe(compare, Option.map(compareOf(measured)));

const measure =
  (data: StatsData) =>
  (metric: string): Measured => {
    const spec = parseSpec(metric);
    const aggregate = aggregateFor(data.aggregates)(spec);
    return { spec, aggregate, data, daily: dailyFor(data)(spec) };
  };

const statsOf =
  (request: StatsRequest) =>
  (measured: Measured, metric: string): MetricStats => {
    const days = daysBetween(request.period);
    return {
      metric,
      aggregate: measured.aggregate,
      ...summarize(measured)(days),
      daysWithAnyRecord: anyRecordDays(measured.data, days),
      ...optional("firstRecord")(firstRecordOf(measured.daily)),
      ...optional("buckets")(bucketsOption(request.bucket, measured, days)),
      ...optional("compare")(compareOption(request.compare, measured)),
    };
  };

export const computeStats =
  (request: StatsRequest) =>
  (data: StatsData): readonly MetricStats[] => {
    const stats = statsOf(request);
    const measureOf = measure(data);
    return pipe(
      request.metrics,
      Arr.map((metric) => stats(measureOf(metric), metric)),
    );
  };

export type { StatsData } from "./life-groups.ts";

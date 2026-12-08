import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { GOAL_PERIODS } from "#/shared/life-record/model/life-body.ts";
import type { Aggregate } from "#/shared/life-record/model/life-body.ts";

import { monthOf, weekStartOf } from "./life-calendar.ts";
import { aggregateFor, dailyOf, summarize } from "./life-daily.ts";
import type { Daily, MetricSpec, StatEvent, Summary } from "./life-daily.ts";

/** @hime5 watashi-mcp.life-groups.buckets-by-name */
export const LIFE_BUCKET = {
  none: "none",
} as const;

/** @hime5 watashi-mcp.life-groups.buckets */
export const BUCKETS = [...GOAL_PERIODS, LIFE_BUCKET.none] as const;

export type Bucket = (typeof BUCKETS)[number];

export type StatsData = Readonly<{
  events: readonly StatEvent[];
  aggregates: Readonly<Record<string, Aggregate>>;
}>;

export type BucketValue = Readonly<{ bucket: string; value?: number; daysLogged: number }>;

type GroupValue = Readonly<{ group: string }> & Summary;

export type Measured = Readonly<{
  spec: MetricSpec;
  aggregate: Aggregate;
  data: StatsData;
  daily: Daily;
}>;

type DayGroup = readonly [string, readonly string[]];

export const dailyFor =
  (data: StatsData) =>
  (spec: MetricSpec): Daily =>
    dailyOf({ spec, aggregate: aggregateFor(data.aggregates)(spec), events: data.events });

export const optional =
  <Key extends string>(key: Key) =>
  <Value>(value: Option.Option<Value>): Partial<Record<Key, Value>> =>
    Option.match(value, { onNone: () => ({}), onSome: (present) => Rec.singleton(key, present) });

const bucketKey =
  (bucket: Bucket) =>
  (day: string): string => {
    if (bucket === "week") {
      return weekStartOf(day);
    }
    if (bucket === "month") {
      return monthOf(day);
    }
    return day;
  };

const groupValue =
  (measured: Measured) =>
  ([group, groupDays]: DayGroup): GroupValue => ({
    group,
    ...summarize(measured)(groupDays),
  });

const compactBucket = (group: GroupValue): BucketValue => ({
  bucket: group.group,
  ...optional("value")(Option.fromUndefinedOr(group.value)),
  daysLogged: group.daysLogged,
});

export type Scope = Readonly<{ measured: Measured; days: readonly string[] }>;

export const bucketsOf =
  ({ measured, days }: Scope) =>
  (bucket: Bucket): readonly BucketValue[] =>
    pipe(
      days,
      Arr.groupBy(bucketKey(bucket)),
      Rec.toEntries,
      Arr.sortWith(([key]: DayGroup) => key, Str.Order),
      Arr.map(groupValue(measured)),
      Arr.map(compactBucket),
    );

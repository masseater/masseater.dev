import {
  Array as Arr,
  Number as Num,
  Option,
  Order,
  Record as Rec,
  String as Str,
  pipe,
} from "effect";

import { table } from "#/markdown.ts";
import { MAXIMUM, MEDIAN, TAIL, percentile } from "#/stats.ts";

/** @hime5 work-metrics.rules.rule-span */
export type RuleSpan = Readonly<{
  name: string;
  startTimeUnixNano: string;
  endTimeUnixNano: string;
  attributes: Readonly<Record<string, unknown>>;
}>;

/** @hime5 work-metrics.rules.rule-cost */
export type RuleCost = Readonly<{
  linter: string;
  rule: string;
  runs: number;
  totalMillis: number;
  p50Millis: number;
  p90Millis: number;
  maxMillis: number;
}>;

/** @hime5 work-metrics.rules.run */
type Run = Readonly<{ linter: string; rule: string; millis: number }>;

/** @hime5 work-metrics.rules.rule-suffix */
const RULE_SUFFIX = ".rule";

/** @hime5 work-metrics.rules.nanos-per-milli */
const NANOS_PER_MILLI = 1_000_000;

/** @hime5 work-metrics.rules.digits */
const DIGITS = 3;

/** @hime5 work-metrics.rules.nothing */
const NOTHING = 0;

/** @hime5 work-metrics.rules.separator */
const SEPARATOR = "\u0000";

const millisOf = (span: RuleSpan): number =>
  Number(BigInt(span.endTimeUnixNano) - BigInt(span.startTimeUnixNano)) / NANOS_PER_MILLI;

const linterOf = (name: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(name, Str.endsWith(RULE_SUFFIX)),
    Option.map(Str.slice(NOTHING, -RULE_SUFFIX.length)),
  );

const runOf = (span: RuleSpan): Option.Option<Run> =>
  Option.all({
    linter: linterOf(span.name),
    rule: Option.fromNullishOr(span.attributes[`${span.name}.id`]).pipe(Option.map(String)),
  }).pipe(Option.map(({ linter, rule }) => ({ linter, rule, millis: millisOf(span) })));

const at =
  (rank: number) =>
  (values: readonly number[]): number =>
    Option.getOrElse(percentile(rank)(values), () => NOTHING);

const byTotal = Order.flip(Order.mapInput(Num.Order, (cost: RuleCost) => cost.totalMillis));

const costOf = ([first, ...rest]: readonly [Run, ...Run[]]): RuleCost => {
  const millis = pipe(
    [first, ...rest],
    Arr.map((run) => run.millis),
  );
  return {
    linter: first.linter,
    rule: first.rule,
    runs: millis.length,
    totalMillis: Num.sumAll(millis),
    p50Millis: at(MEDIAN)(millis),
    p90Millis: at(TAIL)(millis),
    maxMillis: at(MAXIMUM)(millis),
  };
};

const runKeyOf = (run: Run): string => Arr.join([run.linter, run.rule], SEPARATOR);

export const ruleCosts = (spans: readonly RuleSpan[]): readonly RuleCost[] => {
  const costs = pipe(
    spans,
    Arr.map(runOf),
    Arr.getSomes,
    Arr.groupBy(runKeyOf),
    Rec.values,
    Arr.map(costOf),
  );
  return Arr.sort(costs, byTotal);
};

/** @hime5 work-metrics.rules.columns */
const COLUMNS = ["linter", "rule", "runs", "totalMillis", "p50Millis", "p90Millis", "maxMillis"];

const rowOf = (cost: RuleCost): Readonly<Record<string, string | number>> => ({
  ...cost,
  totalMillis: cost.totalMillis.toFixed(DIGITS),
  p50Millis: cost.p50Millis.toFixed(DIGITS),
  p90Millis: cost.p90Millis.toFixed(DIGITS),
  maxMillis: cost.maxMillis.toFixed(DIGITS),
});

export const ruleSummary = (costs: readonly RuleCost[]): string =>
  pipe(costs, Arr.map(rowOf), table(COLUMNS));

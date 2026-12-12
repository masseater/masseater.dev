import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";
import { array, boolean, constantFrom, integer, record } from "fast-check";

import { ruleCosts, ruleSummary } from "./rules.ts";
import type { MetricSeries, RuleCost, RuleSpan } from "./rules.ts";

/** @hime5 work-metrics.rules.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.rules.test.zero */
const ZERO = 0;

/** @hime5 work-metrics.rules.test.one */
const ONE = 1;

/** @hime5 work-metrics.rules.test.milli */
const MILLI = 1_000_000;

/** @hime5 work-metrics.rules.test.percent */
const PERCENT = 100;

/** @hime5 work-metrics.rules.test.median */
const MEDIAN = 50;

/** @hime5 work-metrics.rules.test.tail */
const TAIL = 90;

/** @hime5 work-metrics.rules.test.max-spans */
const MAX_SPANS = 10;

/** @hime5 work-metrics.rules.test.max-points */
const MAX_POINTS = 10;

/** @hime5 work-metrics.rules.test.max-millis */
const MAX_MILLIS = 50;

/** @hime5 work-metrics.rules.test.max-count */
const MAX_COUNT = 20;

/** @hime5 work-metrics.rules.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [ONE];

/** @hime5 work-metrics.rules.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.rules.test.span-spec */
type SpanSpec = Readonly<{ linter: string; rule: string; millis: number; isRuleSpan: boolean }>;

/** @hime5 work-metrics.rules.test.diag-spec */
type DiagSpec = Readonly<{
  linter: string;
  rule: string;
  runStamp: string;
  count: number;
  isDiagnosticsMetric: boolean;
}>;

/** @hime5 work-metrics.rules.test.plan */
type RulesPlan = Readonly<{ spans: readonly SpanSpec[]; points: readonly DiagSpec[] }>;

/** @hime5 work-metrics.rules.test.expected */
type ExpectedRules = Readonly<{
  descending: boolean;
  rows: readonly RuleCost[];
  summaryHasHeader: boolean;
}>;

const nearestRank = (rank: number, values: readonly number[]): number => {
  const ordered = Arr.sort(values, Num.Order);
  const idx = Math.max(Math.ceil((rank / PERCENT) * ordered.length) - ONE, ZERO);
  return Option.getOrElse(Arr.get(ordered, idx), () => ZERO);
};

const isDescending = (values: readonly number[]): boolean => {
  for (let index = ONE; index < values.length; index += ONE) {
    const prev = Arr.get(values, index - ONE);
    const curr = Arr.get(values, index);
    if (Option.isSome(prev) && Option.isSome(curr) && prev.value < curr.value) {
      return false;
    }
  }
  return true;
};

const byLinterRule = Order.mapInput(Str.Order, (cost: RuleCost) => `${cost.linter}:${cost.rule}`);

const canonicalCosts = (costs: readonly RuleCost[]): readonly RuleCost[] =>
  Arr.sort(costs, byLinterRule);

const maxPerRunSeries = (
  points: readonly DiagSpec[],
): ReadonlyMap<string, Readonly<{ rule: string; count: number }>> => {
  const maxMap = new Map<string, { rule: string; count: number }>();
  for (const point of points) {
    if (point.isDiagnosticsMetric) {
      const key = `${point.runStamp}|${point.linter}|${point.rule}`;
      const entry = maxMap.getOrInsertComputed(key, () => ({ rule: point.rule, count: ZERO }));
      entry.count = Math.max(entry.count, point.count);
    }
  }
  return maxMap;
};

const modelDiagnostics = (points: readonly DiagSpec[]): ReadonlyMap<string, number> => {
  const byRule = new Map<string, number>();
  for (const entry of maxPerRunSeries(points).values()) {
    const current = byRule.get(entry.rule) ?? ZERO;
    byRule.set(entry.rule, current + entry.count);
  }
  return byRule;
};

const toModelRow = (
  bucket: Readonly<{ linter: string; rule: string; durations: readonly number[] }>,
  diagMap: ReadonlyMap<string, number>,
): RuleCost => ({
  linter: bucket.linter,
  rule: bucket.rule,
  runs: bucket.durations.length,
  totalMillis: Num.sumAll(bucket.durations),
  p50Millis: nearestRank(MEDIAN, bucket.durations),
  p90Millis: nearestRank(TAIL, bucket.durations),
  maxMillis: Math.max(ZERO, ...bucket.durations),
  diagnostics: diagMap.get(bucket.rule) ?? ZERO,
});

const modelRuleCosts = (plan: RulesPlan): ExpectedRules => {
  const diagMap = modelDiagnostics(plan.points);
  const grouped = new Map<string, { linter: string; rule: string; durations: number[] }>();
  for (const spec of plan.spans) {
    if (spec.isRuleSpan) {
      const key = `${spec.linter}:${spec.rule}`;
      const bucket = grouped.getOrInsertComputed(key, () => ({
        linter: spec.linter,
        rule: spec.rule,
        durations: [],
      }));
      bucket.durations.push(spec.millis);
    }
  }
  const rows = Arr.map([...grouped.values()], (bucket) => toModelRow(bucket, diagMap));
  return { descending: true, rows: canonicalCosts(rows), summaryHasHeader: true };
};

const spanNameFor = (spec: SpanSpec): string => {
  if (spec.isRuleSpan) {
    return `${spec.linter}.rule`;
  }
  return `${spec.linter}.check`;
};

const toRuleSpan = (spec: SpanSpec): RuleSpan => {
  const name = spanNameFor(spec);
  return {
    name,
    startTimeUnixNano: String(MILLI),
    endTimeUnixNano: String(MILLI + spec.millis * MILLI),
    attributes: { [`${name}.id`]: spec.rule },
  };
};

const toDataPoint = (point: DiagSpec): Readonly<Record<string, unknown>> => ({
  attributes: { "lint.check": point.linter, "lint.rule": point.rule },
  startTimeUnixNano: point.runStamp,
  asInt: String(point.count),
});

const toMetricSeries = (points: readonly DiagSpec[]): readonly MetricSeries[] => [
  {
    name: "lint.diagnostics",
    dataPoints: pipe(
      points,
      Arr.filter((point) => point.isDiagnosticsMetric),
      Arr.map(toDataPoint),
    ),
  },
  {
    name: "lint.other",
    dataPoints: pipe(
      points,
      Arr.filter((point) => !point.isDiagnosticsMetric),
      Arr.map(toDataPoint),
    ),
  },
];

const observedAt = (observations: readonly Observation[], checkpoint: string): unknown => {
  for (const entry of observations) {
    if (entry.checkpoint === checkpoint) {
      return entry.value;
    }
  }
  return { missingCheckpoint: checkpoint };
};

const checkResult = (
  observations: readonly Observation[],
  law: string,
  expected: unknown,
): Verdict => differs("result", law, observedAt(observations, "result"), expected) ?? pass;

/** @hime5 work-metrics.rules.test.span-spec-arb */
const spanSpecArb = record({
  linter: constantFrom("y8", "oxlint"),
  rule: constantFrom("MD001", "MD009", "MD010"),
  millis: integer({ min: ONE, max: MAX_MILLIS }),
  isRuleSpan: boolean(),
});

/** @hime5 work-metrics.rules.test.diag-spec-arb */
const diagSpecArb = record({
  linter: constantFrom("y8", "oxlint"),
  rule: constantFrom("MD001", "MD009", "MD010"),
  runStamp: constantFrom("1", "2", "3"),
  count: integer({ min: ZERO, max: MAX_COUNT }),
  isDiagnosticsMetric: boolean(),
});

/** @hime5 work-metrics.rules.test.rules-plan-arb */
const rulesPlanArb = record({
  spans: array(spanSpecArb, { minLength: ZERO, maxLength: MAX_SPANS }),
  points: array(diagSpecArb, { minLength: ZERO, maxLength: MAX_POINTS }),
});

oracleProperty({
  id: "work-metrics.rules.costs-and-diagnostics",
  owns: ["src/time-lint-rules/rules.ts#ruleCosts", "src/time-lint-rules/rules.ts#ruleSummary"],
  law: {
    statement:
      "ruleCosts sums durations and computes percentiles per <linter>.rule span ignoring non-rule spans, keeps the maximum diagnostic count per (startTimeUnixNano, check, rule) series and sums across runs, sorts descending by totalMillis, and ruleSummary renders the markdown table.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated rule spans and lint.diagnostics data points with integer millisecond durations.",
  },
  histories: { arbitrary: rulesPlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelRuleCosts(plan),
  driver: (plan, observe) => {
    const spans = pipe(plan.spans, Arr.map(toRuleSpan));
    const costs = ruleCosts(toMetricSeries(plan.points))(spans);
    const summary = ruleSummary(costs);
    const totals = pipe(
      costs,
      Arr.map((cost) => cost.totalMillis),
    );
    observe("result", {
      descending: isDescending(totals),
      rows: canonicalCosts(costs),
      summaryHasHeader: pipe(summary, Str.includes("totalMillis")),
    });
  },
  check: (_plan, observations, expected) =>
    checkResult(observations, "lint rule duration and diagnostics aggregation", expected),
});

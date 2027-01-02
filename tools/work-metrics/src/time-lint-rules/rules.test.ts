import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";
import { array, boolean, constantFrom, integer, record } from "fast-check";

import { ruleCosts, ruleSummary } from "./rules.ts";
import type { RuleCost, RuleSpan } from "./rules.ts";

/** @hime5 work-metrics.rules.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.rules.test.no-duration */
const NO_DURATION = 0;

/** @hime5 work-metrics.rules.test.lowest-index */
const LOWEST_INDEX = 0;

/** @hime5 work-metrics.rules.test.min-spans */
const MIN_SPANS = 0;

/** @hime5 work-metrics.rules.test.neighbor-step */
const NEIGHBOR_STEP = 1;

/** @hime5 work-metrics.rules.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.rules.test.rank-offset */
const RANK_OFFSET = 1;

/** @hime5 work-metrics.rules.test.min-duration */
const MIN_DURATION = 1;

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

/** @hime5 work-metrics.rules.test.max-millis */
const MAX_MILLIS = 50;

/** @hime5 work-metrics.rules.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.rules.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.rules.test.span-spec */
type SpanSpec = Readonly<{ linter: string; rule: string; millis: number; isRuleSpan: boolean }>;

/** @hime5 work-metrics.rules.test.plan */
type RulesPlan = Readonly<{ spans: readonly SpanSpec[] }>;

/** @hime5 work-metrics.rules.test.expected */
type ExpectedRules = Readonly<{
  descending: boolean;
  rows: readonly RuleCost[];
  summaryHasHeader: boolean;
}>;

const nearestRank = (rank: number, values: readonly number[]): number => {
  const ordered = Arr.sort(values, Num.Order);
  const idx = Math.max(Math.ceil((rank / PERCENT) * ordered.length) - RANK_OFFSET, LOWEST_INDEX);
  return Option.getOrElse(Arr.get(ordered, idx), () => NO_DURATION);
};

const isDescending = (values: readonly number[]): boolean => {
  for (let index = NEIGHBOR_STEP; index < values.length; index += NEIGHBOR_STEP) {
    const prev = Arr.get(values, index - NEIGHBOR_STEP);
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

const toModelRow = (
  bucket: Readonly<{ linter: string; rule: string; durations: readonly number[] }>,
): RuleCost => ({
  linter: bucket.linter,
  rule: bucket.rule,
  runs: bucket.durations.length,
  totalMillis: Num.sumAll(bucket.durations),
  p50Millis: nearestRank(MEDIAN, bucket.durations),
  p90Millis: nearestRank(TAIL, bucket.durations),
  maxMillis: Math.max(NO_DURATION, ...bucket.durations),
});

const modelRuleCosts = (plan: RulesPlan): ExpectedRules => {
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
  const rows = Arr.map([...grouped.values()], (bucket) => toModelRow(bucket));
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
  millis: integer({ min: MIN_DURATION, max: MAX_MILLIS }),
  isRuleSpan: boolean(),
});

/** @hime5 work-metrics.rules.test.rules-plan-arb */
const rulesPlanArb = record({
  spans: array(spanSpecArb, { minLength: MIN_SPANS, maxLength: MAX_SPANS }),
});

oracleProperty({
  id: "work-metrics.rules.costs",
  owns: ["src/time-lint-rules/rules.ts#ruleCosts", "src/time-lint-rules/rules.ts#ruleSummary"],
  law: {
    statement:
      "ruleCosts sums durations and computes percentiles per <linter>.rule span ignoring non-rule spans, sorts descending by totalMillis, and ruleSummary renders the markdown table.",
    authority: AUTHORITY,
    limits: "Evaluated over generated rule spans with integer millisecond durations.",
  },
  histories: { arbitrary: rulesPlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelRuleCosts(plan),
  driver: (plan, observe) => {
    const spans = pipe(plan.spans, Arr.map(toRuleSpan));
    const costs = ruleCosts(spans);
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
    checkResult(observations, "lint rule duration aggregation", expected),
});

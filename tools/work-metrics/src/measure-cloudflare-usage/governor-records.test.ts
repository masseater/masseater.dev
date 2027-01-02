import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, String as Str, pipe } from "effect";
import { array, constant, constantFrom, double, integer, oneof, record } from "fast-check";
import type { Arbitrary } from "fast-check";

import { planDemotions } from "./governor.ts";
import type { DemotionRecord } from "./governor.ts";
import { summarizeObservabilityUsage } from "./observability-usage.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";

/** @hime5 work-metrics.governor-records.test.authority */
const AUTHORITY = "masseater/masseater.dev#2385 4 サンプリング 下げた率をデプロイで戻さない";

/** @hime5 work-metrics.governor-records.test.bytes-per-gb */
const BYTES_PER_GB = 1_000_000_000;

/** @hime5 work-metrics.governor-records.test.limit-gb */
const LIMIT_GB = 0.41;

/** @hime5 work-metrics.governor-records.test.restore-margin */
const RESTORE_MARGIN = 2;

/** @hime5 work-metrics.governor-records.test.max-bytes */
const MAX_BYTES = 300_000_000;

/** @hime5 work-metrics.governor-records.test.min-rate */
const MIN_RATE = 0.001;

/** @hime5 work-metrics.governor-records.test.names */
const NAMES: readonly string[] = ["site-a", "site-b", "site-c"];

/** @hime5 work-metrics.governor-records.test.no-bytes */
const NO_BYTES = 0;

/** @hime5 work-metrics.governor-records.test.unsampled-rate */
const UNSAMPLED_RATE = 0;

/** @hime5 work-metrics.governor-records.test.full-rate */
const FULL_RATE = 1;

/** @hime5 work-metrics.governor-records.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.governor-records.test.event-count */
const EVENT_COUNT = 1;

/** @hime5 work-metrics.governor-records.test.window-days */
const WINDOW_DAYS = 1;

/** @hime5 work-metrics.governor-records.test.max-usage */
const MAX_USAGE = 4;

/** @hime5 work-metrics.governor-records.test.max-demoted */
const MAX_DEMOTED = 3;

/** @hime5 work-metrics.governor-records.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.governor-records.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.governor-records.test.rate */
const rateArb = double({ min: MIN_RATE, max: FULL_RATE, noNaN: true });

/** @hime5 work-metrics.governor-records.test.optional-rate */
const NO_RATE = Option.getOrUndefined(Option.none<number>());

/** @hime5 work-metrics.governor-records.test.optional-rate-arb */
const optionalRate = oneof(constant(NO_RATE), rateArb);

/** @hime5 work-metrics.governor-records.test.name */
const nameArb = constantFrom(...NAMES);

/** @hime5 work-metrics.governor-records.test.usage-item */
const usageItem = record({ service: nameArb, bytes: integer({ min: NO_BYTES, max: MAX_BYTES }) });

/** @hime5 work-metrics.governor-records.test.demoted-item */
const demotedItem = record({
  name: nameArb,
  rate: rateArb,
  logsRate: optionalRate,
  tracesRate: optionalRate,
});

/** @hime5 work-metrics.governor-records.test.plan-type */
interface Plan {
  readonly usage: readonly Readonly<{ service: string; bytes: number }>[];
  readonly demoted: readonly (DemotionRecord & Readonly<{ name: string }>)[];
}

/** @hime5 work-metrics.governor-records.test.plan */
const planArb: Arbitrary<Plan> = record({
  usage: array(usageItem, { maxLength: MAX_USAGE }),
  demoted: array(demotedItem, { maxLength: MAX_DEMOTED }),
});

const entriesOf = (plan: Plan): readonly ObservabilityUsageEntry[] =>
  pipe(
    plan.usage,
    Arr.map(({ service, bytes }) => ({
      dataset: "cloudflare-workers",
      service,
      bytes,
      events: EVENT_COUNT,
    })),
  );

const recordsOf = (plan: Plan): ReadonlyMap<string, DemotionRecord> =>
  new Map(
    pipe(
      plan.demoted,
      Arr.map(({ name, ...demotion }) => [name, demotion] as const),
    ),
  );

const configuredOf = (demotion: DemotionRecord): number =>
  Math.max(demotion.logsRate ?? UNSAMPLED_RATE, demotion.tracesRate ?? UNSAMPLED_RATE) || FULL_RATE;

const restoredOf =
  (records: ReadonlyMap<string, DemotionRecord>) =>
  ({ service, bytes }: Readonly<{ service: string; bytes: number }>): number =>
    pipe(
      Option.fromNullishOr(records.get(service)),
      Option.match({
        onNone: () => bytes,
        onSome: (demotion) => (bytes / demotion.rate) * configuredOf(demotion),
      }),
    );

const expectedCleared = (plan: Plan): readonly string[] => {
  const records = recordsOf(plan);
  const limit = LIMIT_GB * BYTES_PER_GB;
  const restored = pipe(plan.usage, Arr.map(restoredOf(records)), Num.sumAll);
  const total = pipe(
    plan.usage,
    Arr.map(({ bytes }) => bytes),
    Num.sumAll,
  );
  if (total > limit || restored >= limit / RESTORE_MARGIN) {
    return [];
  }
  return Arr.sort([...records.keys()], Str.Order);
};

const observedAt = (observations: readonly Observation[]): unknown =>
  pipe(
    observations,
    Arr.findFirst((entry) => entry.checkpoint === "cleared"),
    Option.map(({ value }) => value),
    Option.getOrNull,
  );

const check = (observed: unknown, expected: readonly string[]): Verdict =>
  differs(
    "cleared",
    "records are cleared only when the full-volume projection of the tier is under half its limit",
    observed,
    expected,
  ) ?? pass;

oracleProperty({
  id: "work-metrics.governor.records-cleared",
  owns: [
    "src/measure-cloudflare-usage/governor.ts#planDemotions",
    "src/measure-cloudflare-usage/governor.ts#projectBytes",
  ],
  law: {
    statement:
      "planDemotions clears every demotion record of a tier under its limit only when the tier's usage, with each demoted Worker projected back from its demoted rate to the larger of its recorded logs and traces rates, is under half the limit.",
    authority: AUTHORITY,
    limits: "One tier of up to three Workers, no inventory, so no new demotions.",
  },
  histories: { arbitrary: planArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: expectedCleared,
  driver: (plan, observe) => {
    const result = planDemotions({
      usage24h: summarizeObservabilityUsage({ entries: entriesOf(plan), windowDays: WINDOW_DAYS }),
      workers: [],
      records: recordsOf(plan),
      dailyLimitGb: LIMIT_GB,
    });
    observe("cleared", result.cleared);
  },
  check: (_plan, observations, expected) => check(observedAt(observations), expected),
});

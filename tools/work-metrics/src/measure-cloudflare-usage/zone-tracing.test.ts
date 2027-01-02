import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, pipe } from "effect";
import { array, boolean, constantFrom, double, integer, record } from "fast-check";
import type { Arbitrary } from "fast-check";

import type { DemotionRecord } from "./governor.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";
import { planZoneTracing } from "./zone-tracing.ts";
import type { ZoneTracingPlan } from "./zone-tracing.ts";

/** @hime5 work-metrics.zone-tracing.test.authority */
const AUTHORITY = "masseater/masseater.dev#2660 設計 governor が zone の sampling_ratio を下げる";

/** @hime5 work-metrics.zone-tracing.test.bytes-per-gb */
const BYTES_PER_GB = 1_000_000_000;

/** @hime5 work-metrics.zone-tracing.test.limit-gb */
const LIMIT_GB = 0.05;

/** @hime5 work-metrics.zone-tracing.test.sampling-ratio */
const SAMPLING_RATIO = 0.01;

/** @hime5 work-metrics.zone-tracing.test.demoted-ratio */
const DEMOTED_RATIO = 0.001;

/** @hime5 work-metrics.zone-tracing.test.restore-margin */
const RESTORE_MARGIN = 2;

/** @hime5 work-metrics.zone-tracing.test.max-bytes */
const MAX_BYTES = 40_000_000;

/** @hime5 work-metrics.zone-tracing.test.max-entries */
const MAX_ENTRIES = 5;

/** @hime5 work-metrics.zone-tracing.test.min-rate */
const MIN_RATE = 0.0001;

/** @hime5 work-metrics.zone-tracing.test.min-events */
const MIN_EVENTS = 0;

/** @hime5 work-metrics.zone-tracing.test.min-bytes */
const MIN_BYTES = 0;

/** @hime5 work-metrics.zone-tracing.test.max-events */
const MAX_EVENTS = 1;

/** @hime5 work-metrics.zone-tracing.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.zone-tracing.test.runs */
const RUNS = 200;

/** @hime5 work-metrics.zone-tracing.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.zone-tracing.test.entry */
const entryArb = record({
  dataset: constantFrom("otel", "cloudflare-workers"),
  service: constantFrom("", "(none)", "site-a"),
  bytes: integer({ min: MIN_BYTES, max: MAX_BYTES }),
  events: integer({ min: MIN_EVENTS, max: MAX_EVENTS }),
});

/** @hime5 work-metrics.zone-tracing.test.history-type */
interface History {
  readonly entries: readonly ObservabilityUsageEntry[];
  readonly demoted: boolean;
  readonly rate: number;
}

/** @hime5 work-metrics.zone-tracing.test.history */
const historyArb: Arbitrary<History> = record({
  entries: array(entryArb, { maxLength: MAX_ENTRIES }),
  demoted: boolean(),
  rate: double({ min: MIN_RATE, max: SAMPLING_RATIO, noNaN: true }),
});

/** @hime5 work-metrics.zone-tracing.test.expected */
type Expected = Readonly<{ bytes24h: number; kind: string; rate: number | null }>;

const recordOf = (history: History): Option.Option<DemotionRecord> => {
  if (history.demoted) {
    return Option.some({ rate: history.rate, tracesRate: SAMPLING_RATIO });
  }
  return Option.none();
};

const rateOf = (action: ZoneTracingPlan["action"]): number | null => {
  if (action.kind === "demote") {
    return action.record.rate;
  }
  return Option.getOrNull(Option.none<number>());
};

const zoneBytesOf = (entries: readonly ObservabilityUsageEntry[]): number =>
  pipe(
    entries,
    Arr.filter(({ dataset, service }) => dataset === "otel" && service !== "site-a"),
    Arr.map(({ bytes }) => bytes),
    Num.sumAll,
  );

const kindOf = (history: History, bytes24h: number): string => {
  const limit = LIMIT_GB * BYTES_PER_GB;
  if (!history.demoted) {
    if (bytes24h > limit) {
      return "demote";
    }
    return "keep";
  }
  if ((bytes24h / history.rate) * SAMPLING_RATIO < limit / RESTORE_MARGIN) {
    return "restore";
  }
  return "keep";
};

const expectedOf = (history: History): Expected => {
  const bytes24h = zoneBytesOf(history.entries);
  const kind = kindOf(history, bytes24h);
  const rate = Option.getOrNull(Option.liftPredicate(DEMOTED_RATIO, () => kind === "demote"));
  return { bytes24h, kind, rate };
};

const observedAt = (observations: readonly Observation[], checkpoint: string): unknown =>
  pipe(
    observations,
    Arr.findFirst((entry) => entry.checkpoint === checkpoint),
    Option.map(({ value }) => value),
    Option.getOrNull,
  );

const check = (observations: readonly Observation[], expected: Expected): Verdict =>
  differs(
    "bytes24h",
    "only unnamed otel rows count as the zone's traces",
    observedAt(observations, "bytes24h"),
    expected.bytes24h,
  ) ??
  differs(
    "kind",
    "a zone over its limit is demoted, and a demoted zone is restored only when its full-rate projection is under half the limit",
    observedAt(observations, "kind"),
    expected.kind,
  ) ??
  differs(
    "rate",
    "a demoted zone is recorded at the demoted ratio",
    observedAt(observations, "rate"),
    expected.rate,
  ) ??
  pass;

oracleProperty({
  id: "work-metrics.zone-tracing.plan",
  owns: [
    "src/measure-cloudflare-usage/zone-tracing.ts#planZoneTracing",
    "src/measure-cloudflare-usage/zone-tracing.ts#isZoneTraces",
  ],
  law: {
    statement:
      "planZoneTracing counts the bytes of otel rows without a service name, demotes an undemoted zone whose bytes exceed the limit to the demoted ratio, and restores a demoted zone only when its bytes scaled from the demoted rate to the default ratio are under half the limit; otherwise it keeps the zone as it is.",
    authority: AUTHORITY,
    limits: "One zone, the default ratio as the recorded traces rate.",
  },
  histories: { arbitrary: historyArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: expectedOf,
  driver: (history, observe) => {
    const plan = planZoneTracing({
      entries: history.entries,
      record: recordOf(history),
      dailyLimitGb: LIMIT_GB,
    });
    observe("bytes24h", plan.bytes24h);
    observe("kind", plan.action.kind);
    observe("rate", rateOf(plan.action));
  },
  check: (_history, observations, expected) => check(observations, expected),
});

import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Order, String as Str, pipe } from "effect";
import { array, constantFrom, integer, record } from "fast-check";

import {
  observabilityUsageMarkdown,
  summarizeObservabilityUsage,
  toBytesPerEvent,
  toIngestedGb,
  toRollingRetentionGbMonth,
} from "./observability-usage.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";

/** @hime5 work-metrics.observability-usage.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.observability-usage.test.no-events */
const NO_EVENTS = 0;

/** @hime5 work-metrics.observability-usage.test.no-days */
const NO_DAYS = 0;

/** @hime5 work-metrics.observability-usage.test.no-traffic */
const NO_TRAFFIC = 0;

/** @hime5 work-metrics.observability-usage.test.min-entries */
const MIN_ENTRIES = 0;

/** @hime5 work-metrics.observability-usage.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.observability-usage.test.bytes-per-gb */
const BYTES_PER_GB = 1_000_000_000;

/** @hime5 work-metrics.observability-usage.test.rolling-days */
const ROLLING_DAYS = 7;

/** @hime5 work-metrics.observability-usage.test.free-ingestion-gb */
const FREE_INGESTION_GB = 50;

/** @hime5 work-metrics.observability-usage.test.free-retention-gb */
const FREE_RETENTION_GB = 10;

/** @hime5 work-metrics.observability-usage.test.percent-scale */
const PERCENT_SCALE = 100;

/** @hime5 work-metrics.observability-usage.test.gb-digits */
const GB_DIGITS = 3;

/** @hime5 work-metrics.observability-usage.test.rate-digits */
const RATE_DIGITS = 1;

/** @hime5 work-metrics.observability-usage.test.max-window-days */
const MAX_WINDOW_DAYS = 30;

/** @hime5 work-metrics.observability-usage.test.max-entries */
const MAX_ENTRIES = 8;

/** @hime5 work-metrics.observability-usage.test.max-gb */
const MAX_GB = 20;

/** @hime5 work-metrics.observability-usage.test.max-events */
const MAX_EVENTS = 1_000_000;

/** @hime5 work-metrics.observability-usage.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.observability-usage.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.observability-usage.test.entry-spec */
type EntrySpec = Readonly<{ dataset: string; service: string; gb: number; events: number }>;

/** @hime5 work-metrics.observability-usage.test.plan */
type UsagePlan = Readonly<{ windowDays: number; entries: readonly EntrySpec[] }>;

/** @hime5 work-metrics.observability-usage.test.ranked-pair */
type RankedPair = Readonly<{ name: string; bytes: number }>;

/** @hime5 work-metrics.observability-usage.test.expected */
type ExpectedUsage = Readonly<{
  totalIngestedFixed: string;
  totalRetentionFixed: string;
  ingestionPercentFixed: string;
  retentionPercentFixed: string;
  bpeRounded: number;
  zeroEventsBpe: number;
  zeroWindowRetention: number;
  directGb: number;
  datasets: readonly string[];
  services: readonly string[];
  markdownHasIngestion: boolean;
  markdownHasRetention: boolean;
}>;

const normalizeLabel = (value: string): string => {
  if (value === "") {
    return "(none)";
  }
  return value;
};

const byRankedPair: Order.Order<RankedPair> = Order.combine(
  Order.flip(Order.mapInput(Num.Order, (pair: RankedPair) => pair.bytes)),
  Order.mapInput(Str.Order, (pair: RankedPair) => pair.name),
);

const rankBucketNames = (
  entries: readonly EntrySpec[],
  pick: (entry: EntrySpec) => string,
): readonly string[] => {
  const bytesByKey = new Map<string, number>();
  for (const entry of entries) {
    const key = normalizeLabel(pick(entry));
    const prev = bytesByKey.get(key) ?? NO_TRAFFIC;
    bytesByKey.set(key, prev + entry.gb * BYTES_PER_GB);
  }
  const pairs = Arr.map([...bytesByKey.entries()], ([name, bytes]): RankedPair => ({
    name,
    bytes,
  }));
  return pipe(
    Arr.sort(pairs, byRankedPair),
    Arr.map((pair) => pair.name),
  );
};

const retentionFor = (totalGb: number, windowDays: number): number => {
  if (windowDays > NO_DAYS) {
    return (totalGb / windowDays) * ROLLING_DAYS;
  }
  return NO_TRAFFIC;
};

const bpeFor = (totalBytes: number, totalEvents: number): number => {
  if (totalEvents > NO_EVENTS) {
    return totalBytes / totalEvents;
  }
  return NO_TRAFFIC;
};

const modelUsage = (plan: UsagePlan): ExpectedUsage => {
  let totalGb = NO_TRAFFIC;
  let totalEvents = NO_EVENTS;
  for (const entry of plan.entries) {
    totalGb += entry.gb;
    totalEvents += entry.events;
  }
  const retentionGbMonth = retentionFor(totalGb, plan.windowDays);
  const ingestionPct = (totalGb / FREE_INGESTION_GB) * PERCENT_SCALE;
  const retentionPct = (retentionGbMonth / FREE_RETENTION_GB) * PERCENT_SCALE;
  return {
    totalIngestedFixed: totalGb.toFixed(GB_DIGITS),
    totalRetentionFixed: retentionGbMonth.toFixed(GB_DIGITS),
    ingestionPercentFixed: ingestionPct.toFixed(RATE_DIGITS),
    retentionPercentFixed: retentionPct.toFixed(RATE_DIGITS),
    bpeRounded: Math.round(bpeFor(totalGb * BYTES_PER_GB, totalEvents)),
    zeroEventsBpe: NO_TRAFFIC,
    zeroWindowRetention: NO_TRAFFIC,
    directGb: totalGb,
    datasets: rankBucketNames(plan.entries, (entry) => entry.dataset),
    services: rankBucketNames(plan.entries, (entry) => entry.service),
    markdownHasIngestion: true,
    markdownHasRetention: true,
  };
};

const toEntry = (spec: EntrySpec): ObservabilityUsageEntry => ({
  dataset: spec.dataset,
  service: spec.service,
  bytes: spec.gb * BYTES_PER_GB,
  events: spec.events,
});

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

/** @hime5 work-metrics.observability-usage.test.entry-spec-arb */
const entrySpecArb = record({
  dataset: constantFrom("workers-logs", "workers-traces", ""),
  service: constantFrom("worker-alpha", "worker-beta", ""),
  gb: integer({ min: NO_TRAFFIC, max: MAX_GB }),
  events: integer({ min: NO_EVENTS, max: MAX_EVENTS }),
});

/** @hime5 work-metrics.observability-usage.test.usage-plan-arb */
const usagePlanArb = record({
  windowDays: integer({ min: NO_DAYS, max: MAX_WINDOW_DAYS }),
  entries: array(entrySpecArb, { minLength: MIN_ENTRIES, maxLength: MAX_ENTRIES }),
});

oracleProperty({
  id: "work-metrics.observability-usage.gb-retention-and-free-tier",
  owns: [
    "src/measure-cloudflare-usage/observability-usage.ts#summarizeObservabilityUsage",
    "src/measure-cloudflare-usage/observability-usage.ts#observabilityUsageMarkdown",
    "src/measure-cloudflare-usage/observability-usage.ts#toIngestedGb",
    "src/measure-cloudflare-usage/observability-usage.ts#toBytesPerEvent",
    "src/measure-cloudflare-usage/observability-usage.ts#toRollingRetentionGbMonth",
  ],
  law: {
    statement:
      "summarizeObservabilityUsage computes total ingested GB (bytes / 1e9), 7-day rolling retention GB-month ((bytes / windowDays) * 7 / 1e9, or 0 when windowDays <= 0), bytes per event (0 when events <= 0), paid free-tier percentages against 50 GB and 10 GB-month, ranks dataset and service buckets by descending bytes then ascending name, and observabilityUsageMarkdown renders those formatted totals.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated observability entries with whole-GB byte counts and 0..30 windowDays.",
  },
  histories: { arbitrary: usagePlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelUsage(plan),
  driver: (plan, observe) => {
    const entries = pipe(plan.entries, Arr.map(toEntry));
    const report = summarizeObservabilityUsage({ windowDays: plan.windowDays, entries });
    const markdown = observabilityUsageMarkdown(report);
    const totalIngestedFixed = report.totalIngestedGb.toFixed(GB_DIGITS);
    const totalRetentionFixed = report.totalRollingRetentionGbMonth.toFixed(GB_DIGITS);
    const ingestionPercentFixed = report.ingestionFreeTierPercent.toFixed(RATE_DIGITS);
    const retentionPercentFixed = report.retentionFreeTierPercent.toFixed(RATE_DIGITS);
    const ingestionText = `${totalIngestedFixed} GB (${ingestionPercentFixed}% of 50 GB paid free tier)`;
    const retentionText = `${totalRetentionFixed} GB-month (${retentionPercentFixed}% of 10 GB-month paid free tier)`;
    observe("result", {
      totalIngestedFixed,
      totalRetentionFixed,
      ingestionPercentFixed,
      retentionPercentFixed,
      bpeRounded: Math.round(toBytesPerEvent(report.totalBytes, report.totalEvents)),
      zeroEventsBpe: toBytesPerEvent(report.totalBytes, NO_EVENTS),
      zeroWindowRetention: toRollingRetentionGbMonth(report.totalBytes, NO_DAYS),
      directGb: toIngestedGb(report.totalBytes),
      datasets: pipe(
        report.byDataset,
        Arr.map((bucket) => bucket.name),
      ),
      services: pipe(
        report.byService,
        Arr.map((bucket) => bucket.name),
      ),
      markdownHasIngestion: pipe(markdown, Str.includes(ingestionText)),
      markdownHasRetention: pipe(markdown, Str.includes(retentionText)),
    });
  },
  check: (_plan, observations, expected) =>
    checkResult(observations, "observability usage GB, retention, and markdown summary", expected),
});

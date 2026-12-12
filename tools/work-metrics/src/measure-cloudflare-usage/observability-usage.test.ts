import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import {
  observabilityUsageMarkdown,
  summarizeObservabilityUsage,
  toBytesPerEvent,
  toIngestedGb,
  toRollingRetentionGbMonth,
} from "./observability-usage.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";

/** @hime5 work-metrics.observability-usage.test.window-days */
const WINDOW_DAYS = 14;

/** @hime5 work-metrics.observability-usage.test.alpha-logs-bytes */
const ALPHA_LOGS_BYTES = 10_000_000_000;

/** @hime5 work-metrics.observability-usage.test.alpha-logs-events */
const ALPHA_LOGS_EVENTS = 5_000_000;

/** @hime5 work-metrics.observability-usage.test.alpha-traces-bytes */
const ALPHA_TRACES_BYTES = 4_000_000_000;

/** @hime5 work-metrics.observability-usage.test.alpha-traces-events */
const ALPHA_TRACES_EVENTS = 1_000_000;

/** @hime5 work-metrics.observability-usage.test.beta-logs-bytes */
const BETA_LOGS_BYTES = 6_000_000_000;

/** @hime5 work-metrics.observability-usage.test.beta-logs-events */
const BETA_LOGS_EVENTS = 2_000_000;

/** @hime5 work-metrics.observability-usage.test.expected-total-gb */
const EXPECTED_TOTAL_GB = 20;

/** @hime5 work-metrics.observability-usage.test.expected-total-retention */
const EXPECTED_TOTAL_RETENTION = 10;

/** @hime5 work-metrics.observability-usage.test.expected-ingestion-percent */
const EXPECTED_INGESTION_PERCENT = 40;

/** @hime5 work-metrics.observability-usage.test.expected-retention-percent */
const EXPECTED_RETENTION_PERCENT = 100;

/** @hime5 work-metrics.observability-usage.test.expected-alpha-bytes-per-event */
const EXPECTED_ALPHA_LOGS_BPE = 2000;

/** @hime5 work-metrics.observability-usage.test.zero */
const ZERO = 0;

/** @hime5 work-metrics.observability-usage.test.precision */
const PRECISION = 6;

/** @hime5 work-metrics.observability-usage.test.sample-entries */
const SAMPLE_ENTRIES: readonly ObservabilityUsageEntry[] = [
  {
    dataset: "workers-logs",
    service: "worker-alpha",
    bytes: ALPHA_LOGS_BYTES,
    events: ALPHA_LOGS_EVENTS,
  },
  {
    dataset: "workers-traces",
    service: "worker-alpha",
    bytes: ALPHA_TRACES_BYTES,
    events: ALPHA_TRACES_EVENTS,
  },
  {
    dataset: "workers-logs",
    service: "worker-beta",
    bytes: BETA_LOGS_BYTES,
    events: BETA_LOGS_EVENTS,
  },
];

test("computes ingested GB, 7-day rolling retention GB-month, and paid free-tier utilization", () => {
  const report = summarizeObservabilityUsage({
    windowDays: WINDOW_DAYS,
    entries: SAMPLE_ENTRIES,
  });
  const datasets = pipe(
    report.byDataset,
    Arr.map((bucket) => bucket.name),
  );
  const services = pipe(
    report.byService,
    Arr.map((bucket) => bucket.name),
  );

  expect(report.totalIngestedGb).toBeCloseTo(EXPECTED_TOTAL_GB, PRECISION);
  expect(report.totalRollingRetentionGbMonth).toBeCloseTo(EXPECTED_TOTAL_RETENTION, PRECISION);
  expect(report.ingestionFreeTierPercent).toBeCloseTo(EXPECTED_INGESTION_PERCENT, PRECISION);
  expect(report.retentionFreeTierPercent).toBeCloseTo(EXPECTED_RETENTION_PERCENT, PRECISION);
  expect(datasets).toStrictEqual(["workers-logs", "workers-traces"]);
  expect(services).toStrictEqual(["worker-alpha", "worker-beta"]);
});

test("handles zero events/window days and formats observability markdown", () => {
  const report = summarizeObservabilityUsage({
    windowDays: WINDOW_DAYS,
    entries: SAMPLE_ENTRIES,
  });
  const markdown = observabilityUsageMarkdown(report);

  expect(toBytesPerEvent(ALPHA_LOGS_BYTES, ALPHA_LOGS_EVENTS)).toBe(EXPECTED_ALPHA_LOGS_BPE);
  expect(toBytesPerEvent(ALPHA_LOGS_BYTES, ZERO)).toBe(ZERO);
  expect(toRollingRetentionGbMonth(ALPHA_LOGS_BYTES, ZERO)).toBe(ZERO);
  expect(toIngestedGb(ALPHA_LOGS_BYTES)).toBe(EXPECTED_TOTAL_RETENTION);
  expect(markdown).toContain("20.000 GB (40.0% of 50 GB paid free tier)");
  expect(markdown).toContain("10.000 GB-month (100.0% of 10 GB-month paid free tier)");
});

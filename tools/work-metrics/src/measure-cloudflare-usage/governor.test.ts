import { Array as Arr, Option, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import {
  DEFAULT_DAILY_LIMIT_GB,
  DEFAULT_DEMOTED_SAMPLE_RATE,
  buildSettingsPatch,
  deduplicateDemotionNotifications,
  formatDemotionNotification,
  planDemotions,
} from "./governor.ts";
import { summarizeObservabilityUsage } from "./observability-usage.ts";
import { analyzeWorkerInventory } from "./worker-inventory.ts";

/** @hime5 work-metrics.governor.test.one-day */
const ONE_DAY = 1;

/** @hime5 work-metrics.governor.test.heavy-bytes */
const HEAVY_BYTES = 1_000_000_000;

/** @hime5 work-metrics.governor.test.medium-bytes */
const MEDIUM_BYTES = 500_000_000;

/** @hime5 work-metrics.governor.test.small-bytes */
const SMALL_BYTES = 100_000_000;

/** @hime5 work-metrics.governor.test.events */
const EVENTS = 100_000;

/** @hime5 work-metrics.governor.test.ten-percent */
const TEN_PERCENT = 0.1;

/** @hime5 work-metrics.governor.test.one-percent */
const ONE_PERCENT = 0.01;

/** @hime5 work-metrics.governor.test.full-rate */
const FULL_RATE = 1;

test("plans demotions for top contributors until projected 24h ingestion is at or below daily limit", () => {
  const usage24h = summarizeObservabilityUsage({
    windowDays: ONE_DAY,
    entries: [
      { dataset: "workers-logs", service: "heavy-worker", bytes: HEAVY_BYTES, events: EVENTS },
      { dataset: "workers-logs", service: "medium-worker", bytes: MEDIUM_BYTES, events: EVENTS },
      { dataset: "workers-logs", service: "already-low", bytes: SMALL_BYTES, events: EVENTS },
    ],
  });
  const inventory = analyzeWorkerInventory([
    {
      scriptName: "heavy-worker",
      observability: Option.some({
        enabled: true,
        logs: { enabled: true, invocation_logs: true, head_sampling_rate: FULL_RATE },
        traces: { enabled: true, head_sampling_rate: TEN_PERCENT },
      }),
    },
    {
      scriptName: "medium-worker",
      observability: Option.some({
        enabled: true,
        logs: { enabled: true, invocation_logs: true, head_sampling_rate: TEN_PERCENT },
        traces: { enabled: false },
      }),
    },
    {
      scriptName: "already-low",
      observability: Option.some({
        enabled: true,
        logs: { enabled: true, invocation_logs: true, head_sampling_rate: ONE_PERCENT },
        traces: { enabled: true, head_sampling_rate: ONE_PERCENT },
      }),
    },
  ]);
  const plan = planDemotions({
    usage24h,
    workers: inventory.workers,
    dailyLimitGb: DEFAULT_DAILY_LIMIT_GB,
    targetSampleRate: DEFAULT_DEMOTED_SAMPLE_RATE,
  });
  const demotedNames = pipe(
    plan.demotions,
    Arr.map((item) => item.scriptName),
  );

  expect(plan.exceeded).toBe(true);
  expect(demotedNames).toStrictEqual(["heavy-worker"]);
  expect(plan.projectedGb24h).toBeLessThanOrEqual(DEFAULT_DAILY_LIMIT_GB);
});

test("does not plan demotions when 24h usage is within daily limit", () => {
  const usage24h = summarizeObservabilityUsage({
    windowDays: ONE_DAY,
    entries: [
      { dataset: "workers-logs", service: "heavy-worker", bytes: MEDIUM_BYTES, events: EVENTS },
    ],
  });
  const inventory = analyzeWorkerInventory([
    {
      scriptName: "heavy-worker",
      observability: Option.some({ enabled: true, logs: { enabled: true } }),
    },
  ]);
  const plan = planDemotions({ usage24h, workers: inventory.workers });

  expect(plan.exceeded).toBe(false);
  expect(plan.demotions).toStrictEqual([]);
});

test("preserves existing observability fields when building settings patch", () => {
  const patch = buildSettingsPatch(
    Option.some({
      enabled: true,
      logs: {
        enabled: true,
        invocation_logs: true,
        persist: true,
        head_sampling_rate: TEN_PERCENT,
      },
      traces: { enabled: true, persist: true, head_sampling_rate: FULL_RATE },
      issues: { enabled: true },
    }),
    DEFAULT_DEMOTED_SAMPLE_RATE,
  );

  expect(patch).toStrictEqual({
    observability: {
      enabled: true,
      logs: {
        enabled: true,
        invocation_logs: true,
        persist: true,
        head_sampling_rate: DEFAULT_DEMOTED_SAMPLE_RATE,
      },
      traces: {
        enabled: true,
        persist: true,
        head_sampling_rate: DEFAULT_DEMOTED_SAMPLE_RATE,
      },
      issues: { enabled: true },
    },
  });
});

test("deduplicates demotion notifications per dayUtc, scriptName, and before/after rates", () => {
  const planned = [
    {
      scriptName: "heavy-worker",
      bytes24h: HEAVY_BYTES,
      ingestedGb24h: FULL_RATE,
      beforeLogsRate: Option.some(FULL_RATE),
      beforeTracesRate: Option.some(TEN_PERCENT),
      afterRate: DEFAULT_DEMOTED_SAMPLE_RATE,
    },
  ];
  const first = deduplicateDemotionNotifications({
    planned,
    sentKeys: [],
    dayUtc: "2026-12-11",
  });
  const second = deduplicateDemotionNotifications({
    planned,
    sentKeys: first.nextSentKeys,
    dayUtc: "2026-12-11",
  });
  const nextDay = deduplicateDemotionNotifications({
    planned,
    sentKeys: first.nextSentKeys,
    dayUtc: "2026-12-12",
  });

  expect(first.toNotify).toHaveLength(ONE_DAY);
  expect(second.toNotify).toStrictEqual([]);
  expect(nextDay.toNotify).toHaveLength(ONE_DAY);
});

test("formats demotion notification with Worker name, 24h usage, and before/after sampling rates", () => {
  const message = formatDemotionNotification([
    {
      scriptName: "heavy-worker",
      bytes24h: HEAVY_BYTES,
      ingestedGb24h: FULL_RATE,
      beforeLogsRate: Option.some(FULL_RATE),
      beforeTracesRate: Option.some(TEN_PERCENT),
      afterRate: DEFAULT_DEMOTED_SAMPLE_RATE,
    },
  ]);

  expect(message).toContain("heavy-worker");
  expect(message).toContain("1.000 GB");
  expect(message).toContain("logs 1 -> 0.01");
  expect(message).toContain("traces 0.1 -> 0.01");
});

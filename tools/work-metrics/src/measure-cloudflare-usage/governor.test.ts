import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";
import { boolean, constantFrom, integer, record } from "fast-check";

import {
  buildSettingsPatch,
  deduplicateDemotionNotifications,
  demotionNotificationKey,
  formatDemotionNotification,
  planDemotions,
} from "./governor.ts";
import type { PlannedDemotion } from "./governor.ts";
import { summarizeObservabilityUsage } from "./observability-usage.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";
import { analyzeWorkerInventory } from "./worker-inventory.ts";
import type { WorkerSettingsRecord } from "./worker-inventory.ts";

/** @hime5 work-metrics.governor.test.runs */
const RUNS = 100;
/** @hime5 work-metrics.governor.test.no-traffic */
const NO_TRAFFIC = 0;

/** @hime5 work-metrics.governor.test.no-notices */
const NO_NOTICES = 0;
/** @hime5 work-metrics.governor.test.daily-notices */
const DAILY_NOTICES = 1;

/** @hime5 work-metrics.governor.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.governor.test.window-days */
const WINDOW_DAYS = 1;

/** @hime5 work-metrics.governor.test.ingested-gb */
const INGESTED_GB = 1;
/** @hime5 work-metrics.governor.test.bytes-per-tenth-gb */
const BYTES_PER_TENTH_GB = 100_000_000;
/** @hime5 work-metrics.governor.test.tenths-per-gb */
const TENTHS_PER_GB = 10;
/** @hime5 work-metrics.governor.test.events */
const EVENTS = 100_000;
/** @hime5 work-metrics.governor.test.daily-limit-gb */
const DAILY_LIMIT_GB = 1.5;
/** @hime5 work-metrics.governor.test.target-rate */
const TARGET_RATE = 0.01;
/** @hime5 work-metrics.governor.test.full-rate */
const FULL_RATE = 1;
/** @hime5 work-metrics.governor.test.ten-percent */
const TEN_PERCENT = 0.1;
/** @hime5 work-metrics.governor.test.max-tenths */
const MAX_TENTHS = 20;
/** @hime5 work-metrics.governor.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];
/** @hime5 work-metrics.governor.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.governor.test.rate-tier */
type RateTier = "low" | "mid" | "full";
/** @hime5 work-metrics.governor.test.candidate */
type Candidate = Readonly<{ name: string; tenths: number; rate: number }>;
/** @hime5 work-metrics.governor.test.demotion-plan-input */
type DemotionScenario = Readonly<{
  heavyTenths: number;
  mediumTenths: number;
  smallTenths: number;
  heavyTier: RateTier;
  mediumTier: RateTier;
  smallTier: RateTier;
}>;
/** @hime5 work-metrics.governor.test.notify-scenario */
type NotifyScenario = Readonly<{
  dayUtc: string;
  nextDayUtc: string;
  logsRate: RateTier;
  tracesRate: RateTier;
  keepPersist: boolean;
  keepIssues: boolean;
}>;

/** @hime5 work-metrics.governor.test.tier-rate */
const TIER_RATE: Readonly<Record<RateTier, number>> = {
  low: TARGET_RATE,
  mid: TEN_PERCENT,
  full: FULL_RATE,
};

const byCandidateOrder: Order.Order<Candidate> = Order.combine(
  Order.flip(Order.mapInput(Num.Order, (item: Candidate) => item.tenths)),
  Order.mapInput(Str.Order, (item: Candidate) => item.name),
);

const savedGbFor = (item: Candidate): number => {
  const gb = item.tenths / TENTHS_PER_GB;
  return Math.max(NO_TRAFFIC, gb - gb * (TARGET_RATE / item.rate));
};

const selectModelDemotions = (
  ordered: readonly Candidate[],
  totalGb: number,
): readonly string[] => {
  let projectedGb = totalGb;
  const demotedNames: string[] = [];
  for (const item of ordered) {
    if (projectedGb <= DAILY_LIMIT_GB) {
      break;
    }
    if (item.rate > TARGET_RATE) {
      projectedGb = Math.max(NO_TRAFFIC, projectedGb - savedGbFor(item));
      demotedNames.push(item.name);
    }
  }
  return demotedNames;
};

const modelDemotions = (
  scenario: DemotionScenario,
): Readonly<{
  exceeded: boolean;
  demotedNames: readonly string[];
  belowLimitOrExhausted: boolean;
}> => {
  const candidates: readonly Candidate[] = [
    { name: "heavy-worker", tenths: scenario.heavyTenths, rate: TIER_RATE[scenario.heavyTier] },
    { name: "medium-worker", tenths: scenario.mediumTenths, rate: TIER_RATE[scenario.mediumTier] },
    { name: "small-worker", tenths: scenario.smallTenths, rate: TIER_RATE[scenario.smallTier] },
  ];
  const totalGb =
    (scenario.heavyTenths + scenario.mediumTenths + scenario.smallTenths) / TENTHS_PER_GB;
  if (totalGb <= DAILY_LIMIT_GB) {
    return { exceeded: false, demotedNames: [], belowLimitOrExhausted: true };
  }
  const ordered = Arr.sort(candidates, byCandidateOrder);
  return {
    exceeded: true,
    demotedNames: selectModelDemotions(ordered, totalGb),
    belowLimitOrExhausted: true,
  };
};

const checkResult = (
  observations: readonly Observation[],
  law: string,
  expected: unknown,
): Verdict => {
  const found = pipe(
    observations,
    Arr.findFirst((entry) => entry.checkpoint === "result"),
    Option.map((entry) => entry.value),
    Option.getOrElse((): unknown => ({ missingCheckpoint: "result" })),
  );
  return differs("result", law, found, expected) ?? pass;
};

const usageEntryOf = (service: string, tenths: number): ObservabilityUsageEntry => ({
  dataset: "workers-logs",
  service,
  bytes: tenths * BYTES_PER_TENTH_GB,
  events: EVENTS,
});

const workerSpecOf = (scriptName: string, tier: RateTier): WorkerSettingsRecord => ({
  scriptName,
  tags: [],
  observability: Option.some({
    enabled: true,
    logs: { enabled: true, head_sampling_rate: TIER_RATE[tier] },
    traces: { enabled: false },
  }),
});

/** @hime5 work-metrics.governor.test.tier-arb */
const tierArb = constantFrom<RateTier>("low", "mid", "full");
/** @hime5 work-metrics.governor.test.tenths-arb */
const tenthsArb = integer({ min: NO_TRAFFIC, max: MAX_TENTHS });

/** @hime5 work-metrics.governor.test.demotion-scenario-arb */
const demotionScenarioArb = record({
  heavyTenths: tenthsArb,
  mediumTenths: tenthsArb,
  smallTenths: tenthsArb,
  heavyTier: tierArb,
  mediumTier: tierArb,
  smallTier: tierArb,
});

oracleProperty({
  id: "work-metrics.governor.plan-demotions-greedy",
  owns: ["src/measure-cloudflare-usage/governor.ts#planDemotions"],
  law: {
    statement:
      "planDemotions performs no demotions when 24h ingestion is at or below dailyLimitGb, and when exceeded greedily demotes eligible workers (current rate > target) in descending byte order until projected 24h ingestion is at or below dailyLimitGb or no eligible workers remain.",
    authority: AUTHORITY,
    limits: "Evaluated over 3-worker usage profiles in 0.1 GB steps and tiers {0.01, 0.1, 1.0}.",
  },
  histories: { arbitrary: demotionScenarioArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (scenario) => modelDemotions(scenario),
  driver: (scenario, observe) => {
    const usage24h = summarizeObservabilityUsage({
      windowDays: WINDOW_DAYS,
      entries: [
        usageEntryOf("heavy-worker", scenario.heavyTenths),
        usageEntryOf("medium-worker", scenario.mediumTenths),
        usageEntryOf("small-worker", scenario.smallTenths),
      ],
    });
    const inventory = analyzeWorkerInventory([
      workerSpecOf("heavy-worker", scenario.heavyTier),
      workerSpecOf("medium-worker", scenario.mediumTier),
      workerSpecOf("small-worker", scenario.smallTier),
    ]);
    const plan = planDemotions({
      usage24h,
      workers: inventory.workers,
      dailyLimitGb: DAILY_LIMIT_GB,
      targetSampleRate: TARGET_RATE,
    });
    const eligibleCount = pipe(
      [scenario.heavyTier, scenario.mediumTier, scenario.smallTier],
      Arr.filter((tier) => tier !== "low"),
      Arr.length,
    );
    observe("result", {
      exceeded: plan.exceeded,
      demotedNames: pipe(
        plan.demotions,
        Arr.map((item) => item.scriptName),
      ),
      belowLimitOrExhausted:
        !plan.exceeded ||
        plan.projectedGb24h <= DAILY_LIMIT_GB ||
        plan.demotions.length === eligibleCount,
    });
  },
  check: (_scenario, observations, expected) =>
    checkResult(observations, "greedy 24h observability demotion planning", expected),
});

/** @hime5 work-metrics.governor.test.notify-scenario-arb */
const notifyScenarioArb = record({
  dayUtc: constantFrom("2026-12-10", "2026-12-11"),
  nextDayUtc: constantFrom("2026-12-12", "2026-12-13"),
  logsRate: tierArb,
  tracesRate: tierArb,
  keepPersist: boolean(),
  keepIssues: boolean(),
});

const runPatchCheck = (
  scenario: NotifyScenario,
  beforeLogs: number,
  beforeTraces: number,
): Readonly<Record<string, unknown>> => {
  const patch = buildSettingsPatch(
    Option.some({
      enabled: true,
      logs: { enabled: true, persist: scenario.keepPersist, head_sampling_rate: beforeLogs },
      traces: { enabled: true, persist: scenario.keepPersist, head_sampling_rate: beforeTraces },
      issues: { enabled: scenario.keepIssues },
    }),
    TARGET_RATE,
  );
  const issuesEnabled = pipe(
    Option.fromNullishOr(patch.observability.issues),
    Option.flatMap((issues) => Option.fromNullishOr(issues.enabled)),
    Option.getOrElse(() => false),
  );
  return {
    patchLogsRate: patch.observability.logs.head_sampling_rate,
    patchTracesRate: patch.observability.traces.head_sampling_rate,
    preservedPersist: patch.observability.logs.persist === true,
    preservedIssues: issuesEnabled,
  };
};

const runNotifyChecks = (scenario: NotifyScenario): Readonly<Record<string, unknown>> => {
  const beforeLogs = TIER_RATE[scenario.logsRate];
  const beforeTraces = TIER_RATE[scenario.tracesRate];
  const item: PlannedDemotion = {
    scriptName: "heavy-worker",
    bytes24h: TENTHS_PER_GB * BYTES_PER_TENTH_GB,
    ingestedGb24h: INGESTED_GB,
    beforeLogsRate: Option.some(beforeLogs),
    beforeTracesRate: Option.some(beforeTraces),
    afterRate: TARGET_RATE,
  };
  const planned: readonly PlannedDemotion[] = [item];
  const first = deduplicateDemotionNotifications({
    planned,
    sentKeys: [],
    dayUtc: scenario.dayUtc,
  });
  const second = deduplicateDemotionNotifications({
    planned,
    sentKeys: first.nextSentKeys,
    dayUtc: scenario.dayUtc,
  });
  const nextDay = deduplicateDemotionNotifications({
    planned,
    sentKeys: first.nextSentKeys,
    dayUtc: scenario.nextDayUtc,
  });
  const key = demotionNotificationKey(scenario.dayUtc, item);
  const message = formatDemotionNotification(planned);
  return {
    ...runPatchCheck(scenario, beforeLogs, beforeTraces),
    firstNotifyCount: first.toNotify.length,
    secondNotifyCount: second.toNotify.length,
    nextDayNotifyCount: nextDay.toNotify.length,
    keyIncludesDay: pipe(key, Str.startsWith(`${scenario.dayUtc}|heavy-worker|`)),
    messageHasRates:
      pipe(message, Str.includes(`logs ${String(beforeLogs)} -> ${String(TARGET_RATE)}`)) &&
      pipe(message, Str.includes(`traces ${String(beforeTraces)} -> ${String(TARGET_RATE)}`)),
  };
};

oracleProperty({
  id: "work-metrics.governor.patch-dedup-and-notification",
  owns: [
    "src/measure-cloudflare-usage/governor.ts#buildSettingsPatch",
    "src/measure-cloudflare-usage/governor.ts#demotionNotificationKey",
    "src/measure-cloudflare-usage/governor.ts#deduplicateDemotionNotifications",
    "src/measure-cloudflare-usage/governor.ts#formatDemotionNotification",
  ],
  law: {
    statement:
      "buildSettingsPatch preserves existing observability fields while updating logs and traces head_sampling_rate to target; deduplicateDemotionNotifications is idempotent on the same dayUtc and re-notifies on a different dayUtc; formatDemotionNotification renders scriptName and before/after rates.",
    authority: AUTHORITY,
    limits: "Evaluated over sampling rate tiers, UTC day pairs, and observability field flags.",
  },
  histories: { arbitrary: notifyScenarioArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (scenario) => ({
    patchLogsRate: TARGET_RATE,
    patchTracesRate: TARGET_RATE,
    preservedPersist: scenario.keepPersist,
    preservedIssues: scenario.keepIssues,
    firstNotifyCount: DAILY_NOTICES,
    secondNotifyCount: NO_NOTICES,
    nextDayNotifyCount: DAILY_NOTICES,
    keyIncludesDay: true,
    messageHasRates: true,
  }),
  driver: (scenario, observe) => {
    observe("result", runNotifyChecks(scenario));
  },
  check: (_scenario, observations, expected) =>
    checkResult(
      observations,
      "settings patch preservation, dedup, and notification text",
      expected,
    ),
});

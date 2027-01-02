import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Option, String as Str, pipe } from "effect";
import { boolean, integer, record } from "fast-check";

import { countWindowDays, resolveBillingWindow } from "./billing.ts";
import type { WindowSource } from "./billing.ts";

/** @hime5 work-metrics.billing.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.billing.test.day-step */
const DAY_STEP = 1;

/** @hime5 work-metrics.billing.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.billing.test.nov-days */
const NOV_DAYS = 30;

/** @hime5 work-metrics.billing.test.min-day */
const MIN_DAY = 1;

/** @hime5 work-metrics.billing.test.max-dec-day */
const MAX_DEC_DAY = 28;

/** @hime5 work-metrics.billing.test.max-days */
const MAX_DAYS = 14;

/** @hime5 work-metrics.billing.test.pad-width */
const PAD_WIDTH = 2;

/** @hime5 work-metrics.billing.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.billing.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.billing.test.plan */
type BillingPlan = Readonly<{
  nowDecDay: number;
  days: number;
  hasSince: boolean;
  sinceDecDay: number;
  hasUntil: boolean;
  untilDecDay: number;
  hasBillingStart: boolean;
  billingStartDecDay: number;
}>;

/** @hime5 work-metrics.billing.test.expected */
type ExpectedBilling = Readonly<{
  since: string;
  until: string;
  windowDays: number;
  source: WindowSource;
  clampedSameDay: number;
  countedDirect: number;
}>;

const padTwo = (value: number): string => pipe(String(value), Str.padStart(PAD_WIDTH, "0"));

const dayNumberToIso = (dayOffset: number): string => {
  if (dayOffset >= DAY_STEP) {
    return `2026-12-${padTwo(dayOffset)}`;
  }
  return `2026-11-${padTwo(NOV_DAYS + dayOffset)}`;
};

const optionalDate = (enabled: boolean, dayOffset: number): Option.Option<string> => {
  if (enabled) {
    return Option.some(dayNumberToIso(dayOffset));
  }
  return Option.none();
};

const optionalBillingStart = (enabled: boolean, dayOffset: number): Option.Option<string> => {
  if (enabled) {
    return Option.some(`${dayNumberToIso(dayOffset)}T00:00:00Z`);
  }
  return Option.none();
};

const resolveCustomOffsets = (
  plan: BillingPlan,
): Readonly<{ source: WindowSource; sinceOffset: number; untilOffset: number }> => {
  let untilOffset = plan.nowDecDay;
  if (plan.hasUntil) {
    untilOffset = plan.untilDecDay;
  }
  let sinceOffset = untilOffset - plan.days;
  if (plan.hasSince) {
    sinceOffset = plan.sinceDecDay;
  }
  return { source: "custom", sinceOffset, untilOffset };
};

const resolveOffsets = (
  plan: BillingPlan,
): Readonly<{ source: WindowSource; sinceOffset: number; untilOffset: number }> => {
  if (plan.hasSince || plan.hasUntil) {
    return resolveCustomOffsets(plan);
  }
  if (plan.hasBillingStart) {
    return {
      source: "billing-period",
      sinceOffset: plan.billingStartDecDay,
      untilOffset: plan.nowDecDay,
    };
  }
  return {
    source: "days-fallback",
    sinceOffset: plan.nowDecDay - plan.days,
    untilOffset: plan.nowDecDay,
  };
};

const modelBilling = (plan: BillingPlan): ExpectedBilling => {
  const { source, sinceOffset, untilOffset } = resolveOffsets(plan);
  const windowDays = Math.max(DAY_STEP, untilOffset - sinceOffset);
  return {
    since: dayNumberToIso(sinceOffset),
    until: dayNumberToIso(untilOffset),
    windowDays,
    source,
    clampedSameDay: DAY_STEP,
    countedDirect: windowDays,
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

/** @hime5 work-metrics.billing.test.billing-plan-arb */
const billingPlanArb = record({
  nowDecDay: integer({ min: MIN_DAY, max: MAX_DEC_DAY }),
  days: integer({ min: DAY_STEP, max: MAX_DAYS }),
  hasSince: boolean(),
  sinceDecDay: integer({ min: MIN_DAY, max: MAX_DEC_DAY }),
  hasUntil: boolean(),
  untilDecDay: integer({ min: MIN_DAY, max: MAX_DEC_DAY }),
  hasBillingStart: boolean(),
  billingStartDecDay: integer({ min: MIN_DAY, max: MAX_DEC_DAY }),
});

oracleProperty({
  id: "work-metrics.billing.window-precedence-and-clamping",
  owns: [
    "src/measure-cloudflare-usage/billing.ts#resolveBillingWindow",
    "src/measure-cloudflare-usage/billing.ts#countWindowDays",
  ],
  law: {
    statement:
      "resolveBillingWindow prioritizes explicit since/until (custom) over billingPeriodStart (billing-period) over subtracting days (days-fallback), truncates ISO timestamps to YYYY-MM-DD, and countWindowDays clamps any non-positive interval to at least 1 day.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated December 2026 dates and 1..14 day windows crossing into November 2026.",
  },
  histories: { arbitrary: billingPlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelBilling(plan),
  driver: (plan, observe) => {
    const nowIsoDate = dayNumberToIso(plan.nowDecDay);
    const window = resolveBillingWindow({
      nowIsoDate,
      days: plan.days,
      since: optionalDate(plan.hasSince, plan.sinceDecDay),
      until: optionalDate(plan.hasUntil, plan.untilDecDay),
      billingPeriodStart: optionalBillingStart(plan.hasBillingStart, plan.billingStartDecDay),
    });
    observe("result", {
      since: window.since,
      until: window.until,
      windowDays: window.windowDays,
      source: window.source,
      clampedSameDay: countWindowDays(nowIsoDate, nowIsoDate),
      countedDirect: countWindowDays(window.since, window.until),
    });
  },
  check: (_plan, observations, expected) =>
    checkResult(observations, "billing window resolution and day clamping", expected),
});

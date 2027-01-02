import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Option } from "effect";
import { boolean, integer, record } from "fast-check";

import { flowOf } from "./flow.ts";
import type { CheckRun, FlowEvent, PullRequestHistory } from "./flow.ts";

/** @hime5 work-metrics.flow.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.flow.test.no-gap */
const NO_GAP = 0;

/** @hime5 work-metrics.flow.test.tie-order */
const TIE_ORDER = 0;

/** @hime5 work-metrics.flow.test.start-time */
const START_TIME = 0;

/** @hime5 work-metrics.flow.test.min-gap */
const MIN_GAP = 1;

/** @hime5 work-metrics.flow.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.flow.test.later-order */
const LATER_ORDER = 1;

/** @hime5 work-metrics.flow.test.check-start-delay */
const CHECK_START_DELAY = 1;

/** @hime5 work-metrics.flow.test.min-pr */
const MIN_PR = 1;

/** @hime5 work-metrics.flow.test.min-eject-delay */
const MIN_EJECT_DELAY = 2;

/** @hime5 work-metrics.flow.test.minute */
const MINUTE = 60_000;

/** @hime5 work-metrics.flow.test.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 work-metrics.flow.test.max-gap */
const MAX_GAP = 10;

/** @hime5 work-metrics.flow.test.max-pr */
const MAX_PR = 50;

/** @hime5 work-metrics.flow.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.flow.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.flow.test.plan */
type FlowPlan = Readonly<{
  prNumber: number;
  merged: boolean;
  ejected: boolean;
  hasBranchUpdate: boolean;
  hasRerun: boolean;
  commitBeforeOpenMin: number;
  openToQueueMin: number;
  ejectDelayMin: number;
  requeueDelayMin: number;
  firstCheckLenMin: number;
  overlapOffsetMin: number;
  rerunLenMin: number;
  tailWaitMin: number;
}>;

/** @hime5 work-metrics.flow.test.expected */
type ExpectedFlow =
  | Readonly<{ merged: false }>
  | Readonly<{
      merged: true;
      repository: string;
      number: number;
      totalSeconds: number;
      beforeQueueSeconds: number;
      queueSeconds: number;
      ciSeconds: number;
      queueWaitSeconds: number;
      pushAfterCommitSeconds: number;
      branchUpdates: number;
      ejections: number;
      checkReruns: number;
    }>;

const countFlag = (flag: boolean): number => {
  if (flag) {
    return LATER_ORDER;
  }
  return TIE_ORDER;
};

const activeQueueMinutes = (plan: FlowPlan, firstQueueMin: number): number => {
  if (plan.ejected) {
    return firstQueueMin + plan.ejectDelayMin + plan.requeueDelayMin;
  }
  return firstQueueMin;
};

const lastCheckEndMinutes = (plan: FlowPlan, checkStartMin: number): number => {
  const checkEndMin = checkStartMin + plan.firstCheckLenMin;
  if (!plan.hasRerun) {
    return checkEndMin;
  }
  const rerunStartMin = checkStartMin + Math.min(plan.overlapOffsetMin, plan.firstCheckLenMin);
  return Math.max(checkEndMin, rerunStartMin + plan.rerunLenMin);
};

const buildEjectionPhase = (
  plan: FlowPlan,
  firstQueueAt: number,
): Readonly<{
  activeQueueAt: number;
  events: readonly FlowEvent[];
  checks: readonly CheckRun[];
}> => {
  if (!plan.ejected) {
    return { activeQueueAt: firstQueueAt, events: [], checks: [] };
  }
  const ejectAt = firstQueueAt + plan.ejectDelayMin * MINUTE;
  const requeueAt = ejectAt + plan.requeueDelayMin * MINUTE;
  return {
    activeQueueAt: requeueAt,
    events: [
      { kind: "dequeued", at: ejectAt },
      { kind: "queued", at: requeueAt },
    ],
    checks: [{ sha: "a", name: "verify", start: firstQueueAt, end: firstQueueAt + MINUTE }],
  };
};

const buildRerunChecks = (
  plan: FlowPlan,
  checkStart: number,
  checkEnd: number,
): Readonly<{ checks: readonly CheckRun[]; lastCheckEnd: number }> => {
  if (!plan.hasRerun) {
    return { checks: [], lastCheckEnd: checkEnd };
  }
  const rerunStart = checkStart + Math.min(plan.overlapOffsetMin, plan.firstCheckLenMin) * MINUTE;
  const rerunEnd = rerunStart + plan.rerunLenMin * MINUTE;
  return {
    checks: [{ sha: "b", name: "verify", start: rerunStart, end: rerunEnd }],
    lastCheckEnd: Math.max(checkEnd, rerunEnd),
  };
};

const maybeEvent = (include: boolean, event: FlowEvent): readonly FlowEvent[] => {
  if (include) {
    return [event];
  }
  return [];
};

const buildQueuePhase = (
  plan: FlowPlan,
  activeQueueAt: number,
): Readonly<{
  events: readonly FlowEvent[];
  checks: readonly CheckRun[];
  lastCheckEnd: number;
}> => {
  const checkStart = activeQueueAt + CHECK_START_DELAY * MINUTE;
  const checkEnd = checkStart + plan.firstCheckLenMin * MINUTE;
  const rerun = buildRerunChecks(plan, checkStart, checkEnd);
  const updateEvents = maybeEvent(plan.hasBranchUpdate, {
    kind: "committed",
    at: checkStart,
    sha: "b",
    merge: true,
  });
  return {
    events: updateEvents,
    checks: [{ sha: "b", name: "verify", start: checkStart, end: checkEnd }, ...rerun.checks],
    lastCheckEnd: rerun.lastCheckEnd,
  };
};

const buildHistory = (plan: FlowPlan): PullRequestHistory => {
  const openAt = plan.commitBeforeOpenMin * MINUTE;
  const firstQueueAt = openAt + plan.openToQueueMin * MINUTE;
  const ejection = buildEjectionPhase(plan, firstQueueAt);
  const queue = buildQueuePhase(plan, ejection.activeQueueAt);
  const mergeEvents = maybeEvent(plan.merged, {
    kind: "merged",
    at: queue.lastCheckEnd + plan.tailWaitMin * MINUTE,
  });
  return {
    repository: "masseater/masseater.dev",
    number: plan.prNumber,
    createdAt: openAt,
    events: [
      { kind: "committed", at: START_TIME, sha: "a", merge: false },
      { kind: "queued", at: firstQueueAt },
      ...ejection.events,
      ...queue.events,
      ...mergeEvents,
    ],
    checks: [...ejection.checks, ...queue.checks],
  };
};

const modelFlow = (plan: FlowPlan): ExpectedFlow => {
  if (!plan.merged) {
    return { merged: false };
  }
  const openMin = plan.commitBeforeOpenMin;
  const activeQueueMin = activeQueueMinutes(plan, openMin + plan.openToQueueMin);
  const checkStartMin = activeQueueMin + CHECK_START_DELAY;
  const lastEndMin = lastCheckEndMinutes(plan, checkStartMin);
  const mergedMin = lastEndMin + plan.tailWaitMin;
  const ciMinutes = lastEndMin - checkStartMin;
  const queueMinutes = mergedMin - activeQueueMin;
  return {
    merged: true,
    repository: "masseater/masseater.dev",
    number: plan.prNumber,
    totalSeconds: (mergedMin - openMin) * SECONDS_PER_MINUTE,
    beforeQueueSeconds: plan.openToQueueMin * SECONDS_PER_MINUTE,
    queueSeconds: queueMinutes * SECONDS_PER_MINUTE,
    ciSeconds: ciMinutes * SECONDS_PER_MINUTE,
    queueWaitSeconds: (queueMinutes - ciMinutes) * SECONDS_PER_MINUTE,
    pushAfterCommitSeconds: plan.commitBeforeOpenMin * SECONDS_PER_MINUTE,
    branchUpdates: countFlag(plan.hasBranchUpdate),
    ejections: countFlag(plan.ejected),
    checkReruns: countFlag(plan.hasRerun),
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

/** @hime5 work-metrics.flow.test.flow-plan-arb */
const flowPlanArb = record({
  prNumber: integer({ min: MIN_PR, max: MAX_PR }),
  merged: boolean(),
  ejected: boolean(),
  hasBranchUpdate: boolean(),
  hasRerun: boolean(),
  commitBeforeOpenMin: integer({ min: NO_GAP, max: MAX_GAP }),
  openToQueueMin: integer({ min: NO_GAP, max: MAX_GAP }),
  ejectDelayMin: integer({ min: MIN_EJECT_DELAY, max: MAX_GAP }),
  requeueDelayMin: integer({ min: MIN_GAP, max: MAX_GAP }),
  firstCheckLenMin: integer({ min: MIN_GAP, max: MAX_GAP }),
  overlapOffsetMin: integer({ min: NO_GAP, max: MAX_GAP }),
  rerunLenMin: integer({ min: MIN_GAP, max: MAX_GAP }),
  tailWaitMin: integer({ min: NO_GAP, max: MAX_GAP }),
});

oracleProperty({
  id: "work-metrics.flow.merge-queue-timing-and-counts",
  owns: ["src/pull-request-flow/flow.ts#flowOf"],
  law: {
    statement:
      "flowOf returns none for unmerged pull requests, and for merged pull requests splits the last merge-queue interval into overlapping CI coverage and queue wait while counting branch updates after first queue, ejections, and check reruns.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated PR histories with minute-aligned timestamps, optional ejection/requeue, branch update, and overlapping check rerun.",
  },
  histories: { arbitrary: flowPlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelFlow(plan),
  driver: (plan, observe) => {
    const result = flowOf(buildHistory(plan));
    const observed = Option.match(result, {
      onNone: (): ExpectedFlow => ({ merged: false }),
      onSome: (flow): ExpectedFlow => ({ merged: true, ...flow }),
    });
    observe("result", observed);
  },
  check: (_plan, observations, expected) =>
    checkResult(observations, "PR merge-queue flow decomposition", expected),
});

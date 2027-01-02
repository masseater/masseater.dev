import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Option, Order, String as Str, pipe } from "effect";
import { array, boolean, constantFrom, record } from "fast-check";

import {
  analyzeWorkerInventory,
  isUnsampledWorker,
  workerInventoryMarkdown,
} from "./worker-inventory.ts";
import type { WorkerSettingsRecord } from "./worker-inventory.ts";

/** @hime5 work-metrics.worker-inventory.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.worker-inventory.test.min-workers */
const MIN_WORKERS = 0;

/** @hime5 work-metrics.worker-inventory.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.worker-inventory.test.low-rate */
const LOW_RATE = 0.1;

/** @hime5 work-metrics.worker-inventory.test.full-rate */
const FULL_RATE = 1;

/** @hime5 work-metrics.worker-inventory.test.max-workers */
const MAX_WORKERS = 6;

/** @hime5 work-metrics.worker-inventory.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.worker-inventory.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.worker-inventory.test.rate-choice */
type RateChoice = "unset" | "low" | "full";

/** @hime5 work-metrics.worker-inventory.test.bool-choice */
type BoolChoice = "unset" | "true" | "false";

/** @hime5 work-metrics.worker-inventory.test.worker-spec */
type WorkerSpec = Readonly<{
  scriptName: string;
  hasObservability: boolean;
  rootEnabled: BoolChoice;
  rootRate: RateChoice;
  logsEnabled: BoolChoice;
  invocationLogs: BoolChoice;
  logsRate: RateChoice;
  tracesEnabled: BoolChoice;
  tracesRate: RateChoice;
  issuesEnabled: BoolChoice;
}>;

/** @hime5 work-metrics.worker-inventory.test.expected */
type ExpectedInventory = Readonly<{
  workerNames: readonly string[];
  unsampledNames: readonly string[];
  predicateMatchesCount: number;
  markdownHasTotal: boolean;
  markdownHasUnsampledCount: boolean;
}>;

const rateOption = (choice: RateChoice): Option.Option<number> => {
  if (choice === "low") {
    return Option.some(LOW_RATE);
  }
  if (choice === "full") {
    return Option.some(FULL_RATE);
  }
  return Option.none();
};

const boolOption = (choice: BoolChoice): Option.Option<boolean> => {
  if (choice === "true") {
    return Option.some(true);
  }
  if (choice === "false") {
    return Option.some(false);
  }
  return Option.none();
};

const boolOrUndefined = (choice: BoolChoice): boolean | undefined =>
  Option.getOrUndefined(boolOption(choice));

const rateOrUndefined = (choice: RateChoice): number | undefined =>
  Option.getOrUndefined(rateOption(choice));

const toRecord = (spec: WorkerSpec): WorkerSettingsRecord => {
  if (!spec.hasObservability) {
    return { scriptName: spec.scriptName, tags: [], observability: Option.none() };
  }
  return {
    scriptName: spec.scriptName,
    tags: [],
    observability: Option.some({
      enabled: boolOrUndefined(spec.rootEnabled),
      head_sampling_rate: rateOrUndefined(spec.rootRate),
      logs: {
        enabled: boolOrUndefined(spec.logsEnabled),
        invocation_logs: boolOrUndefined(spec.invocationLogs),
        head_sampling_rate: rateOrUndefined(spec.logsRate),
      },
      traces: {
        enabled: boolOrUndefined(spec.tracesEnabled),
        head_sampling_rate: rateOrUndefined(spec.tracesRate),
      },
      issues: { enabled: boolOrUndefined(spec.issuesEnabled) },
    }),
  };
};

const isRateUnsampled = (specific: RateChoice, fallback: RateChoice): boolean => {
  let chosen = specific;
  if (chosen === "unset") {
    chosen = fallback;
  }
  return chosen === "unset" || chosen === "full";
};

const isSpecUnsampled = (spec: WorkerSpec): boolean => {
  if (!spec.hasObservability) {
    return false;
  }
  const rootEnabled = spec.rootEnabled === "true";
  let logsEnabled = spec.logsEnabled === "true";
  if (spec.logsEnabled === "unset") {
    logsEnabled = rootEnabled;
  }
  const tracesEnabled = spec.tracesEnabled === "true";
  return (
    (logsEnabled && isRateUnsampled(spec.logsRate, spec.rootRate)) ||
    (tracesEnabled && isRateUnsampled(spec.tracesRate, spec.rootRate))
  );
};

const bySpecName = Order.mapInput(Str.Order, (spec: WorkerSpec) => spec.scriptName);

const modelInventory = (specs: readonly WorkerSpec[]): ExpectedInventory => {
  const sorted = Arr.sort(specs, bySpecName);
  const workerNames = pipe(
    sorted,
    Arr.map((spec) => spec.scriptName),
  );
  const unsampledNames = pipe(
    sorted,
    Arr.filter(isSpecUnsampled),
    Arr.map((spec) => spec.scriptName),
  );
  return {
    workerNames,
    unsampledNames,
    predicateMatchesCount: unsampledNames.length,
    markdownHasTotal: true,
    markdownHasUnsampledCount: true,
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

/** @hime5 work-metrics.worker-inventory.test.worker-spec-arb */
const workerSpecArb = record({
  scriptName: constantFrom("worker-alpha", "worker-beta", "worker-gamma", "worker-delta"),
  hasObservability: boolean(),
  rootEnabled: constantFrom<BoolChoice>("unset", "true", "false"),
  rootRate: constantFrom<RateChoice>("unset", "low", "full"),
  logsEnabled: constantFrom<BoolChoice>("unset", "true", "false"),
  invocationLogs: constantFrom<BoolChoice>("unset", "true", "false"),
  logsRate: constantFrom<RateChoice>("unset", "low", "full"),
  tracesEnabled: constantFrom<BoolChoice>("unset", "true", "false"),
  tracesRate: constantFrom<RateChoice>("unset", "low", "full"),
  issuesEnabled: constantFrom<BoolChoice>("unset", "true", "false"),
});

oracleProperty({
  id: "work-metrics.worker-inventory.sorting-unsampled-and-markdown",
  owns: [
    "src/measure-cloudflare-usage/worker-inventory.ts#analyzeWorkerInventory",
    "src/measure-cloudflare-usage/worker-inventory.ts#isUnsampledWorker",
    "src/measure-cloudflare-usage/worker-inventory.ts#workerInventoryMarkdown",
  ],
  law: {
    statement:
      "analyzeWorkerInventory sorts Workers lexicographically by scriptName, inherits root enabled/sampling defaults for logs and traces, flags any Worker with enabled logs or traces whose effective sample rate is unset or >= 1 via isUnsampledWorker, and workerInventoryMarkdown renders the total and unsampled counts.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated WorkerSettingsRecord lists covering unset, 0.1, and 1.0 sampling rates and root/logs/traces/issues enable toggles.",
  },
  histories: {
    arbitrary: array(workerSpecArb, { minLength: MIN_WORKERS, maxLength: MAX_WORKERS }),
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
  },
  model: (specs) => modelInventory(specs),
  driver: (specs, observe) => {
    const records = pipe(specs, Arr.map(toRecord));
    const report = analyzeWorkerInventory(records);
    const markdown = workerInventoryMarkdown(report);
    const directUnsampled = pipe(report.workers, Arr.filter(isUnsampledWorker));
    const totalLine = `Total Workers: ${String(report.workers.length)}`;
    const unsampledLine = `Unsampled Workers (enabled logs/traces with sample rate unset or >= 1): ${String(report.unsampledWorkers.length)}`;
    observe("result", {
      workerNames: pipe(
        report.workers,
        Arr.map((worker) => worker.scriptName),
      ),
      unsampledNames: pipe(
        report.unsampledWorkers,
        Arr.map((worker) => worker.scriptName),
      ),
      predicateMatchesCount: directUnsampled.length,
      markdownHasTotal: pipe(markdown, Str.includes(totalLine)),
      markdownHasUnsampledCount: pipe(markdown, Str.includes(unsampledLine)),
    });
  },
  check: (_specs, observations, expected) =>
    checkResult(observations, "Worker observability inventory and unsampled detection", expected),
});

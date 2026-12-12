import { Array as Arr, Option, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { analyzeWorkerInventory, workerInventoryMarkdown } from "./worker-inventory.ts";
import type { WorkerSettingsRecord } from "./worker-inventory.ts";

/** @hime5 work-metrics.worker-inventory.test.sampled-rate */
const SAMPLED_RATE = 0.1;

/** @hime5 work-metrics.worker-inventory.test.full-rate */
const FULL_RATE = 1;

/** @hime5 work-metrics.worker-inventory.test.expected-total */
const EXPECTED_TOTAL = 4;

/** @hime5 work-metrics.worker-inventory.test.sample-records */
const SAMPLE_RECORDS: readonly WorkerSettingsRecord[] = [
  {
    scriptName: "worker-sampled",
    observability: Option.some({
      enabled: true,
      logs: { enabled: true, invocation_logs: true, head_sampling_rate: SAMPLED_RATE },
      traces: { enabled: true, head_sampling_rate: SAMPLED_RATE },
      issues: { enabled: true },
    }),
  },
  {
    scriptName: "worker-unset",
    observability: Option.some({
      enabled: true,
      logs: { enabled: true, invocation_logs: true },
      traces: { enabled: false },
    }),
  },
  {
    scriptName: "worker-full-traces",
    observability: Option.some({
      enabled: true,
      logs: { enabled: true, invocation_logs: false, head_sampling_rate: SAMPLED_RATE },
      traces: { enabled: true, head_sampling_rate: FULL_RATE },
    }),
  },
  {
    scriptName: "worker-disabled",
    observability: Option.some({
      enabled: false,
      logs: { enabled: false, invocation_logs: false },
      traces: { enabled: false },
    }),
  },
];

test("extracts full observability inventory and flags unsampled Workers", () => {
  const report = analyzeWorkerInventory(SAMPLE_RECORDS);
  const workerNames = pipe(
    report.workers,
    Arr.map((worker) => worker.scriptName),
  );
  const unsampledNames = pipe(
    report.unsampledWorkers,
    Arr.map((worker) => worker.scriptName),
  );

  expect(report.workers).toHaveLength(EXPECTED_TOTAL);
  expect(workerNames).toStrictEqual([
    "worker-disabled",
    "worker-full-traces",
    "worker-sampled",
    "worker-unset",
  ]);
  expect(unsampledNames).toStrictEqual(["worker-full-traces", "worker-unset"]);
});

test("formats deployed Workers observability inventory markdown", () => {
  const markdown = workerInventoryMarkdown(analyzeWorkerInventory(SAMPLE_RECORDS));

  expect(markdown).toContain("Total Workers: 4");
  expect(markdown).toContain("Unsampled Workers");
  expect(markdown).toContain("worker-unset");
});

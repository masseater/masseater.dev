import { effectWorkerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 telemetry-sink.telemetry.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test(
  "テレメトリーを受ける Worker は alchemy が deploy するのと同じ束ね方で起動する",
  BUNDLING,
  () =>
    expect(
      effectWorkerStarts(new URL("./telemetry.worker.ts", import.meta.url)),
    ).resolves.toBeUndefined(),
);

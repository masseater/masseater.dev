import { effectWorkerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 kikite.kikite.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test("kikite の Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(
    effectWorkerStarts(new URL("./kikite.worker.ts", import.meta.url)),
  ).resolves.toBeUndefined(),
);

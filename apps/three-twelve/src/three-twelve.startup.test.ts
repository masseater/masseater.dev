import { effectWorkerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 three-twelve.three-twelve.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test("three-twelve の Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(
    effectWorkerStarts(new URL("./three-twelve.worker.ts", import.meta.url)),
  ).resolves.toBeUndefined(),
);

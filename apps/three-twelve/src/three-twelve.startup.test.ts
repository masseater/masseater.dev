import { workerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 three-twelve.three-twelve.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test("three-twelve の Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(workerStarts(new URL("./three-twelve.ts", import.meta.url))).resolves.toBeUndefined(),
);

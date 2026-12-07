import { workerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

const BUNDLING = { timeout: 120_000 };

test("yohaku の同期 Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(workerStarts(new URL("./sync.ts", import.meta.url))).resolves.toBeUndefined(),
);

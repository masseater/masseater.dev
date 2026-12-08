import { workerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 watashi-mcp.trait-builder.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test("特性を組み立てる Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(workerStarts(new URL("./trait-builder.ts", import.meta.url))).resolves.toBeUndefined(),
);

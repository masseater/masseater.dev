import { workerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

const BUNDLING = { timeout: 120_000 };

test("masseater.dev の Worker は alchemy が deploy するのと同じ束ね方で起動する", BUNDLING, () =>
  expect(workerStarts(new URL("./site.ts", import.meta.url))).resolves.toBeUndefined(),
);

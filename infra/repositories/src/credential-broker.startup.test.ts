import { workerStarts } from "@masseater.dev/plover/worker-startup";
import { expect, test } from "vite-plus/test";

/** @hime5 repositories.credential-broker.startup.test.bundling */
const BUNDLING = { timeout: 120_000 };

test(
  "credential broker の Worker は alchemy が deploy するのと同じ束ね方で起動する",
  BUNDLING,
  () =>
    expect(
      workerStarts(new URL("./credential-broker.ts", import.meta.url)),
    ).resolves.toBeUndefined(),
);

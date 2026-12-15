import { fileURLToPath } from "node:url";

import { verifyPloverApp } from "@masseater.dev/plover/harness";
import { expect, test } from "vite-plus/test";

import { app } from "./app.ts";

/** @hime5 ai-produced.oracle.test.root */
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** @hime5 ai-produced.oracle.test.oracle-timeout */
const ORACLE_TIMEOUT = 1_800_000;

test(
  "every service and every screen passes plover's oracle",
  () => expect(verifyPloverApp({ root: ROOT, app })).resolves.toBeUndefined(),
  ORACLE_TIMEOUT,
);

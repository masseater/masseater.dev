import { fileURLToPath } from "node:url";

import { migratedD1 } from "@masseater.dev/d1-test";
import { verifyPloverApp } from "@masseater.dev/plover/harness";
import { Effect } from "effect";
import { expect, test } from "vite-plus/test";

import { app } from "./app.ts";

/** @hime5 portfolio.oracle.test.root */
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** @hime5 portfolio.oracle.test.migrations */
const MIGRATIONS = new URL("../drizzle/", import.meta.url).href;

/** @hime5 portfolio.oracle.test.stars */
const STARS = "STARS";

/** @hime5 portfolio.oracle.test.oracle-timeout */
const ORACLE_TIMEOUT = 1_800_000;

test(
  "every service and every screen passes plover's oracle",
  () =>
    expect(
      verifyPloverApp({
        root: ROOT,
        app,
        worker: {
          env: {
            [STARS]: { type: "d1", id: STARS },
            VISITOR_SALT: { type: "text", value: "oracle" },
          },
        },
        prepare: (miniflare) => Effect.asVoid(migratedD1(miniflare, STARS, MIGRATIONS)),
      }),
    ).resolves.toBeUndefined(),
  ORACLE_TIMEOUT,
);

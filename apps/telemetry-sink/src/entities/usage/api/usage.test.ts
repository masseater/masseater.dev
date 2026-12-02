import { describe, expect, it } from "@effect/vitest";
import { makeD1 } from "@masseater.dev/d1-test";
import { drizzle } from "drizzle-orm/d1";
import { Array as Arr, Effect } from "effect";

import { forgetBefore, keptCounts, rowsOn } from "./usage.ts";
import type { UsageCount } from "./usage.ts";

const usage = makeD1({
  migrations: new URL("../../../../drizzle/", import.meta.url).href,
  tables: ["usage_calls"],
});

const TODAY = "2026-12-02";
const YESTERDAY = "2026-12-01";
const ROWS_TODAY = 30;
const ONE_ROW = 1;
const NO_ROWS = 0;

const countOn = (day: string): UsageCount => ({
  day,
  repository: "masseater/ecosystems",
  library: "@r_masseater/wism",
  version: "0.5.0",
  kind: "rule",
  name: "rule",
  calls: ROWS_TODAY,
});

describe("usage", () => {
  it.effect("counts the rows of a day across statements and forgets the days before a cutoff", () =>
    Effect.gen(function* countsRows() {
      yield* usage.resetDatabase;
      const database = yield* usage.database;
      const db = drizzle(database);
      yield* keptCounts(db, [countOn(YESTERDAY)]);
      yield* keptCounts(db, Arr.replicate(countOn(TODAY), ROWS_TODAY));
      const before = yield* rowsOn(db, YESTERDAY);
      yield* forgetBefore(db, TODAY);
      const forgotten = yield* rowsOn(db, YESTERDAY);
      const kept = yield* rowsOn(db, TODAY);
      expect([before, forgotten, kept]).toStrictEqual([ONE_ROW, NO_ROWS, ROWS_TODAY]);
    }),
  );
});

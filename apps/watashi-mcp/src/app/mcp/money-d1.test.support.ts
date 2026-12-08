import { makeD1 } from "@masseater.dev/d1-test";
import { Effect, Layer } from "effect";

import { services } from "#/shared/api/index.server.ts";
import { Database, databaseOf } from "#/shared/db/index.server.ts";
import type { Services } from "#/shared/ledger/index.server.ts";

/** @hime5 watashi-mcp.money-d1.test.support.d1 */
const d1 = makeD1({
  migrations: new URL("../../../drizzle/", import.meta.url).href,
  tables: [
    "ledger_transaction",
    "ledger_import",
    "ledger_balance",
    "ledger_category_rule",
    "ledger_account",
  ],
});

export const { resetDatabase } = d1;

/** @hime5 watashi-mcp.money-d1.test.support.drizzled */
const drizzled = d1.database.pipe(Effect.map(databaseOf));

/** @hime5 watashi-mcp.money-d1.test.support.money-layer @internal */
export const moneyLayer: Layer.Layer<Services> = Layer.mergeAll(
  services,
  Layer.effect(Database, drizzled),
);

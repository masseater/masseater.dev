import { Effect, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { positions } from "#/ledger/index.server.ts";
import { balanceSheet } from "#/ledger/index.ts";
import type { BalanceSheet } from "#/ledger/index.ts";

import { moneyFlow } from "./money-flow.ts";
import type { MoneyFlow } from "./money-flow.ts";
import { monthlyTotals } from "./monthly.ts";
import type { Month } from "./monthly.ts";
import { categoryTotals, dayTotals } from "./report-store.server.ts";
import type { Period } from "./report-store.server.ts";

export const flowReport = (period: Period): Effect.Effect<MoneyFlow, StorageFailed, Database> =>
  pipe(categoryTotals(period), Effect.map(moneyFlow));

export const monthlyReport = ({
  from,
  to,
}: Period): Effect.Effect<readonly Month[], StorageFailed, Database> =>
  pipe(
    dayTotals({ from, to }),
    Effect.map((totals) => monthlyTotals({ from, to, totals })),
  );

export const balanceSheetReport = (
  asOf: string,
): Effect.Effect<BalanceSheet, StorageFailed, Database> =>
  pipe(positions(asOf), Effect.map(balanceSheet));

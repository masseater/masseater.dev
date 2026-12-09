import { DateTime, Effect, Schema } from "effect";

import type { PortalFailed, Upstreams } from "#/api/index.server.ts";
import { rpcBody, served } from "#/api/index.server.ts";
import { BalanceSheet, MoneyFlow, MonthTotal, Settings, TransactionPage } from "#/money/money.ts";
import type { OverviewValue, PeriodInputValue, TransactionsInputValue } from "#/money/money.ts";
import { asOfOf, periodOf, todayJst } from "#/money/period.ts";

import { ReadMoney } from "./read-money.ts";
import { ReadTransactions } from "./read-transactions.ts";

/** @hime5 portal.money.money.month-totals */
const MonthTotals = Schema.Array(MonthTotal);

const overview = (input: PeriodInputValue): Effect.Effect<OverviewValue, PortalFailed, Upstreams> =>
  Effect.gen(function* overviewOf() {
    const now = yield* DateTime.now;
    const today = todayJst(now);
    const period = periodOf({ input, today });
    const asOf = asOfOf({ period, today });
    const reports = yield* Effect.all(
      {
        flow: rpcBody({
          schema: MoneyFlow,
          call: ({ MONEY }) => MONEY.read({ view: "flow", ...period }),
        }),
        months: rpcBody({
          schema: MonthTotals,
          call: ({ MONEY }) => MONEY.read({ view: "monthly", ...period }),
        }),
        sheet: rpcBody({
          schema: BalanceSheet,
          call: ({ MONEY }) => MONEY.read({ view: "balance_sheet", asOf }),
        }),
        settings: rpcBody({
          schema: Settings,
          call: ({ MONEY }) => MONEY.read({ view: "settings" }),
        }),
      },
      { concurrency: "unbounded" },
    );
    return { period, asOf, ...reports };
  });

/**
 * @hime5 portal.money.server.read-money-live
 * @stability experimental
 */
export const ReadMoneyLive = ReadMoney.toLayer(served(overview));

/**
 * @hime5 portal.money.server.read-transactions-live
 * @stability experimental
 */
export const ReadTransactionsLive = ReadTransactions.toLayer(
  served((input: TransactionsInputValue) =>
    rpcBody({
      schema: TransactionPage,
      call: ({ MONEY }) => MONEY.read({ view: "transactions", ...input }),
    }),
  ),
);

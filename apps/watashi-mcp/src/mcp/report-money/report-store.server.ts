import { and, desc, eq, gte, lt, lte, or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { query } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { summedAmount, yenOf } from "#/ledger/index.server.ts";
import type { Category } from "#/ledger/index.ts";
import { transactions } from "#/ledger/index.ts";

import type { CategoryTotal } from "./money-flow.ts";
import type { DayTotal } from "./monthly.ts";

/** @hime5 watashi-mcp.report-money.report-store.period */
export type Period = Readonly<{ from: string; to: string }>;

/** @hime5 watashi-mcp.report-money.report-store.transaction-filter */
export type TransactionFilter = Period &
  Readonly<{ account?: string; category?: Category; cursor?: string }>;

export type Transaction = Omit<typeof transactions.$inferSelect, "normalized" | "hash">;

/** @hime5 watashi-mcp.report-money.report-store.transaction-page */
export type TransactionPage = Readonly<{
  transactions: readonly Transaction[];
  next: string | null;
}>;

/** @hime5 watashi-mcp.report-store.server.page-size */
const PAGE_SIZE = 100;

/** @hime5 watashi-mcp.report-store.server.peek */
const PEEK = 1;

/** @hime5 watashi-mcp.report-store.server.cursor-separator */
const CURSOR_SEPARATOR = "|";

/** @hime5 watashi-mcp.report-store.server.decimal-radix */
const DECIMAL_RADIX = 10;

const inPeriod = ({ from, to }: Period): readonly SQL[] => [
  gte(transactions.date, `${from}-01`),
  lte(transactions.date, `${to}-31`),
];

const afterCursor = (cursor: string): Option.Option<SQL> => {
  const [date, id = ""] = Str.split(CURSOR_SEPARATOR)(cursor);
  const before = Number.parseInt(id, DECIMAL_RADIX);
  const sameDate = and(eq(transactions.date, date), lt(transactions.id, before));
  return Option.fromUndefinedOr(or(lt(transactions.date, date), sameDate));
};

const cursorOf = ({ date, id }: Transaction): string =>
  Arr.join([date, String(id)], CURSOR_SEPARATOR);

const filtersOf = (filter: TransactionFilter): readonly (SQL | undefined)[] =>
  Arr.getSomes([
    Option.map(Option.fromUndefinedOr(filter.account), (account) =>
      eq(transactions.accountId, account),
    ),
    Option.map(Option.fromUndefinedOr(filter.category), (category) =>
      eq(transactions.category, category),
    ),
    Option.flatMap(Option.fromUndefinedOr(filter.cursor), afterCursor),
  ]);

const pageOf = (rows: readonly Transaction[]): TransactionPage => {
  const page = Arr.take(rows, PAGE_SIZE);
  return {
    transactions: page,
    next: pipe(
      Arr.last(page),
      Option.filter(() => rows.length > PAGE_SIZE),
      Option.map(cursorOf),
      Option.getOrNull,
    ),
  };
};

export const listTransactions = (
  filter: TransactionFilter,
): Effect.Effect<TransactionPage, StorageFailed, Database> =>
  query((db) =>
    db
      .select({
        id: transactions.id,
        accountId: transactions.accountId,
        importId: transactions.importId,
        date: transactions.date,
        amount: transactions.amount,
        description: transactions.description,
        memo: transactions.memo,
        category: transactions.category,
        label: transactions.label,
        manual: transactions.manual,
      })
      .from(transactions)
      .where(and(...inPeriod(filter), ...filtersOf(filter)))
      .orderBy(desc(transactions.date), desc(transactions.id))
      .limit(PAGE_SIZE + PEEK),
  ).pipe(Effect.map(pageOf));

export const categoryTotals = (
  period: Period,
): Effect.Effect<readonly CategoryTotal[], StorageFailed, Database> =>
  query((db) =>
    db
      .select({ category: transactions.category, label: transactions.label, amount: summedAmount })
      .from(transactions)
      .where(and(...inPeriod(period)))
      .groupBy(transactions.category, transactions.label),
  ).pipe(
    Effect.map(
      Arr.map(({ category, label, amount }) => ({
        category,
        label: Option.fromNullOr(label),
        amount: yenOf(amount),
      })),
    ),
  );

export const dayTotals = (
  period: Period,
): Effect.Effect<readonly DayTotal[], StorageFailed, Database> =>
  query((db) =>
    db
      .select({ date: transactions.date, category: transactions.category, amount: summedAmount })
      .from(transactions)
      .where(and(...inPeriod(period)))
      .groupBy(transactions.date, transactions.category),
  ).pipe(
    Effect.map(
      Arr.map(({ date, category, amount }) => ({ date, category, amount: yenOf(amount) })),
    ),
  );

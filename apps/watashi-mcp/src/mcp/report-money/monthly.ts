import { Array as Arr, String as Str, pipe } from "effect";

import type { Category } from "#/ledger/index.ts";
import { totalOn } from "#/ledger/index.ts";

/** @hime5 watashi-mcp.report-money.monthly.day-total */
export type DayTotal = Readonly<{ date: string; category: Category; amount: number }>;

/** @hime5 watashi-mcp.report-money.monthly.month */
export type Month = Readonly<{ month: string; income: number; expense: number; balance: number }>;

/** @hime5 watashi-mcp.report-money.monthly.month-range */
export type MonthRange = Readonly<{ from: string; to: string; totals: readonly DayTotal[] }>;

/** @hime5 watashi-mcp.monthly.months-per-year */
const MONTHS_PER_YEAR = 12;

/** @hime5 watashi-mcp.monthly.first-month */
const FIRST_MONTH = 1;

/** @hime5 watashi-mcp.monthly.month-length */
const MONTH_LENGTH = 7;

/** @hime5 watashi-mcp.monthly.month-width */
const MONTH_WIDTH = 2;

/** @hime5 watashi-mcp.monthly.decimal-radix */
const DECIMAL_RADIX = 10;

const indexOf = (month: string): number => {
  const [year, part = ""] = Str.split("-")(month);
  return (
    Number.parseInt(year, DECIMAL_RADIX) * MONTHS_PER_YEAR +
    Number.parseInt(part, DECIMAL_RADIX) -
    FIRST_MONTH
  );
};

const monthAt = (index: number): string => {
  const year = Math.floor(index / MONTHS_PER_YEAR);
  const month = pipe(
    String((index % MONTHS_PER_YEAR) + FIRST_MONTH),
    Str.padStart(MONTH_WIDTH, "0"),
  );
  return `${year}-${month}`;
};

/** @hime5 watashi-mcp.monthly.month-start */
const MONTH_START = 0;

const monthOf = (date: string): string => pipe(date, Str.slice(MONTH_START, MONTH_LENGTH));

export const monthlyTotals = ({ from, to, totals }: MonthRange): readonly Month[] =>
  pipe(
    Arr.range(indexOf(from), indexOf(to)),
    Arr.map(monthAt),
    Arr.map((month) => {
      const rows = pipe(
        totals,
        Arr.filter(({ date }) => monthOf(date) === month),
      );
      const income = totalOn("income")(rows);
      const expense = totalOn("expense")(rows);
      return { month, income, expense, balance: income - expense };
    }),
  );

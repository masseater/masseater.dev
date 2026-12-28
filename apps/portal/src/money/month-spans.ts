import type { MonthTotalValue } from "./money.ts";

/** @hime5 portal.month-spans.zero */
const ZERO = 0;

/** @hime5 portal.money.month-spans.span */
type Span = Readonly<{ high: number; low: number }>;

/** @hime5 portal.money.month-spans.month-spans */
type MonthSpans = Readonly<{ income: Span; expense: Span }>;

export const spansOf = ({ income, expense }: MonthTotalValue): MonthSpans => {
  const base = Math.min(ZERO, income);
  return {
    income: { high: Math.max(ZERO, income), low: base },
    expense: { high: base, low: base - expense },
  };
};

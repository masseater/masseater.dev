import { formatNumber } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { PERCENT, PERCENT_DIGITS } from "bench-summary/schema";
import type { Interval } from "bench-summary/schema";

import { messages } from "#/config/index.ts";

/** @hime5 decision-bench.format.score-digits */
const SCORE_DIGITS = 3;

/** @hime5 decision-bench.format.cost-digits */
const COST_DIGITS = 4;

const fixed = (digits: number): Intl.NumberFormatOptions => ({
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

/** @stability experimental */
export const pointsOf = (value: unknown): LocalizedText =>
  formatNumber(Number(value), fixed(PERCENT_DIGITS));

/** @stability experimental */
export const percent = (ratio: number): LocalizedText => pointsOf(ratio * PERCENT);

/** @stability experimental */
export const percentSign = (ratio: number): LocalizedText =>
  formatNumber(ratio, { style: "percent", ...fixed(PERCENT_DIGITS) });

/** @stability experimental */
export const pointsPercent = (points: number): LocalizedText => percentSign(points / PERCENT);

/** @stability experimental */
export const gap = (ratio: number): LocalizedText =>
  formatNumber(ratio * PERCENT, { signDisplay: "exceptZero", ...fixed(PERCENT_DIGITS) });

export const toPercentPoints = (ratio: number): number => ratio * PERCENT;

/** @stability experimental */
export const usd = (value: number): LocalizedText =>
  formatNumber(value, { style: "currency", currency: "USD", ...fixed(COST_DIGITS) });

/** @stability experimental */
export const withInterval = ({
  value,
  interval,
}: Readonly<{ value: number; interval: Readonly<Interval> }>): LocalizedText =>
  messages.text("withInterval", {
    value: percent(value),
    lower: percent(interval.lower),
    upper: percent(interval.upper),
  });

/** @stability experimental */
export const decimal = (value: number): LocalizedText => formatNumber(value, fixed(SCORE_DIGITS));

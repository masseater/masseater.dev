import type { Interval } from "#/summary/summary.ts";

/** @hime5 bench-summary.format.percent */
export const PERCENT = 100;

/** @hime5 bench-summary.format.percent-digits */
export const PERCENT_DIGITS = 1;

/** @hime5 bench-summary.format.cost-digits */
const COST_DIGITS = 4;

export const percent = (value: number): string => (value * PERCENT).toFixed(PERCENT_DIGITS);

export const percentRange = ({ lower, upper }: Readonly<Interval>): string =>
  `${percent(lower)}〜${percent(upper)}`;

export const usdAmount = (value: number): string => value.toFixed(COST_DIGITS);

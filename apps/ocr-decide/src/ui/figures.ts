import { formatNumber } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";

import { messages } from "#/messages.ts";

/** @hime5 ocr-decide.figures.cost-digits */
const COST_DIGITS = 5;

/** @stability experimental */
export const percent = (rate: number): LocalizedText =>
  formatNumber(rate, { style: "percent", maximumFractionDigits: 0 });

/** @stability experimental */
export const seconds = (value: number, digits: number): LocalizedText =>
  messages.text("secondsValue", {
    seconds: formatNumber(value, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  });

/** @stability experimental */
export const dollars = (value: number): LocalizedText =>
  formatNumber(value, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: COST_DIGITS,
    maximumFractionDigits: COST_DIGITS,
  });

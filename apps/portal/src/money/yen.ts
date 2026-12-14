import { formatMoney, formatNumber } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";

/** @stability experimental */
export const yen = (amount: number): LocalizedText =>
  formatMoney({ amountMinor: amount, currency: "JPY" });

/** @stability experimental */
export const signedYen = (amount: number): LocalizedText =>
  formatNumber(amount, { style: "currency", currency: "JPY", signDisplay: "exceptZero" });

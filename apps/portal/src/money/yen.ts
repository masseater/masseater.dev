import { formatMoney, formatNumber } from "@r_masseater/plover";
import type { verbatim } from "@r_masseater/plover";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const yen = (amount: number): LocalizedText =>
  formatMoney({ amountMinor: amount, currency: "JPY" });

/** @stability experimental */
export const signedYen = (amount: number): LocalizedText =>
  formatNumber(amount, { style: "currency", currency: "JPY", signDisplay: "exceptZero" });

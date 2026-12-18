import { BALANCE_SHEET_SECTION } from "@masseater.dev/portal-protocol";
import { Schema } from "effect";

export const ACCOUNT_CLASS = {
  currentAsset: BALANCE_SHEET_SECTION.currentAsset,
  fixedAsset: BALANCE_SHEET_SECTION.fixedAsset,
  currentLiability: BALANCE_SHEET_SECTION.currentLiability,
  fixedLiability: BALANCE_SHEET_SECTION.fixedLiability,
} as const;

export const ACCOUNT_CLASSES = [
  ACCOUNT_CLASS.currentAsset,
  ACCOUNT_CLASS.fixedAsset,
  ACCOUNT_CLASS.currentLiability,
  ACCOUNT_CLASS.fixedLiability,
] as const;

export const AccountClassSchema = Schema.Literals(ACCOUNT_CLASSES);

export type AccountClass = typeof AccountClassSchema.Type;

/** @hime5 watashi-mcp.accounts.directions */
const DIRECTIONS: Readonly<Record<AccountClass, number>> = {
  "current-asset": 1,
  "fixed-asset": 1,
  "current-liability": -1,
  "fixed-liability": -1,
};

export const directionOf = (accountClass: AccountClass): number => DIRECTIONS[accountClass];

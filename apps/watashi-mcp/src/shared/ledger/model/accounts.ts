import { Schema } from "effect";

/** @hime5 watashi-mcp.accounts.account-classes-by-name */
export const ACCOUNT_CLASS = {
  currentAsset: "current-asset",
  fixedAsset: "fixed-asset",
  currentLiability: "current-liability",
  fixedLiability: "fixed-liability",
} as const;

/** @hime5 watashi-mcp.accounts.account-classes */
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

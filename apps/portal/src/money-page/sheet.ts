import { BALANCE_SHEET_SECTION } from "@masseater.dev/portal-protocol";
import type { verbatim } from "@r_masseater/plover";
import { Array as Arr, Number as Num, pipe } from "effect";

import { messages } from "#/config/index.ts";
import type { AccountBalanceValue, BalanceSheetValue } from "#/money/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type BalanceSheetSection = (typeof BALANCE_SHEET_SECTION)[keyof typeof BALANCE_SHEET_SECTION];

/**
 * @hime5 portal.money-page.sheet.sheet-block
 * @stability experimental
 */
export type SheetBlock = Readonly<{
  label: LocalizedText;
  amount: number;
  tone: BalanceSheetSection;
  accounts: readonly AccountBalanceValue[];
}>;

/** @hime5 portal.sheet.no-amount */
const NO_AMOUNT = 0;

const accountsOf = ({
  accounts,
  tone,
}: Readonly<{
  accounts: readonly AccountBalanceValue[];
  tone: BalanceSheetSection;
}>): readonly AccountBalanceValue[] =>
  pipe(
    accounts,
    Arr.filter((account) => account.class === tone),
  );

const block = ({
  accounts,
  amount,
  label,
  tone,
}: Readonly<{
  accounts: readonly AccountBalanceValue[];
  amount: number;
  label: LocalizedText;
  tone: BalanceSheetSection;
}>): SheetBlock => ({ label, amount, tone, accounts: accountsOf({ accounts, tone }) });

const visible = (blocks: readonly SheetBlock[]): readonly SheetBlock[] =>
  pipe(
    blocks,
    Arr.filter((entry) => entry.amount > NO_AMOUNT),
  );

/** @stability experimental */
export const leftBlocks = (sheet: BalanceSheetValue): readonly SheetBlock[] =>
  visible([
    block({
      accounts: sheet.accounts,
      amount: sheet.left.currentAssets,
      label: messages.text("sheetCurrentAssets"),
      tone: BALANCE_SHEET_SECTION.currentAsset,
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.left.fixedAssets,
      label: messages.text("sheetFixedAssets"),
      tone: BALANCE_SHEET_SECTION.fixedAsset,
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.left.debtExcess,
      label: messages.text("sheetDebtExcess"),
      tone: BALANCE_SHEET_SECTION.debtExcess,
    }),
  ]);

/** @stability experimental */
export const rightBlocks = (sheet: BalanceSheetValue): readonly SheetBlock[] =>
  visible([
    block({
      accounts: sheet.accounts,
      amount: sheet.right.currentLiabilities,
      label: messages.text("sheetCurrentLiabilities"),
      tone: BALANCE_SHEET_SECTION.currentLiability,
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.right.fixedLiabilities,
      label: messages.text("sheetFixedLiabilities"),
      tone: BALANCE_SHEET_SECTION.fixedLiability,
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.right.netAssets,
      label: messages.text("sheetNetAssets"),
      tone: BALANCE_SHEET_SECTION.netAssets,
    }),
  ]);

/** @stability experimental */
export const sideTotal = (blocks: readonly SheetBlock[]): number =>
  pipe(
    blocks,
    Arr.map((entry) => entry.amount),
    Num.sumAll,
  );

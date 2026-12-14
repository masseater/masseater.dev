import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Number as Num, pipe } from "effect";

import { messages } from "#/config/index.ts";
import type { AccountBalanceValue, BalanceSheetValue } from "#/money/index.ts";

/** @hime5 portal.money-page.sheet.block-tone */
export type BlockTone =
  | "current-asset"
  | "fixed-asset"
  | "debt-excess"
  | "current-liability"
  | "fixed-liability"
  | "net-assets";

/**
 * @hime5 portal.money-page.sheet.sheet-block
 * @stability experimental
 */
export type SheetBlock = Readonly<{
  label: LocalizedText;
  amount: number;
  tone: BlockTone;
  accounts: readonly AccountBalanceValue[];
}>;

/** @hime5 portal.sheet.none */
const NONE = 0;

const accountsOf = ({
  accounts,
  tone,
}: Readonly<{
  accounts: readonly AccountBalanceValue[];
  tone: BlockTone;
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
  tone: BlockTone;
}>): SheetBlock => ({ label, amount, tone, accounts: accountsOf({ accounts, tone }) });

const visible = (blocks: readonly SheetBlock[]): readonly SheetBlock[] =>
  pipe(
    blocks,
    Arr.filter((entry) => entry.amount > NONE),
  );

/** @stability experimental */
export const leftBlocks = (sheet: BalanceSheetValue): readonly SheetBlock[] =>
  visible([
    block({
      accounts: sheet.accounts,
      amount: sheet.left.currentAssets,
      label: messages.text("sheetCurrentAssets"),
      tone: "current-asset",
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.left.fixedAssets,
      label: messages.text("sheetFixedAssets"),
      tone: "fixed-asset",
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.left.debtExcess,
      label: messages.text("sheetDebtExcess"),
      tone: "debt-excess",
    }),
  ]);

/** @stability experimental */
export const rightBlocks = (sheet: BalanceSheetValue): readonly SheetBlock[] =>
  visible([
    block({
      accounts: sheet.accounts,
      amount: sheet.right.currentLiabilities,
      label: messages.text("sheetCurrentLiabilities"),
      tone: "current-liability",
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.right.fixedLiabilities,
      label: messages.text("sheetFixedLiabilities"),
      tone: "fixed-liability",
    }),
    block({
      accounts: sheet.accounts,
      amount: sheet.right.netAssets,
      label: messages.text("sheetNetAssets"),
      tone: "net-assets",
    }),
  ]);

/** @stability experimental */
export const sideTotal = (blocks: readonly SheetBlock[]): number =>
  pipe(
    blocks,
    Arr.map((entry) => entry.amount),
    Num.sumAll,
  );

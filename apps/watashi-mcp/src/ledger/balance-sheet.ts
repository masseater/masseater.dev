import { Array as Arr, Number as Num, Option, pipe } from "effect";

import { directionOf, ACCOUNT_CLASS } from "./accounts.ts";
import type { AccountClass } from "./accounts.ts";

/** @hime5 watashi-mcp.ledger.balance-sheet.snapshot */
export type Snapshot = Readonly<{ date: string; balance: number }>;

/** @hime5 watashi-mcp.ledger.balance-sheet.account-position */
export type AccountPosition = Readonly<{
  id: string;
  name: string;
  class: AccountClass;
  snapshot: Option.Option<Snapshot>;
  movement: number;
}>;

/** @hime5 watashi-mcp.ledger.balance-sheet.basis */
export type Basis = "snapshot" | "transactions";

/** @hime5 watashi-mcp.ledger.balance-sheet.account-balance */
export type AccountBalance = Readonly<{
  id: string;
  name: string;
  class: AccountClass;
  amount: number;
  basis: Basis;
}>;

/** @hime5 watashi-mcp.ledger.balance-sheet.balance-sheet */
export type BalanceSheet = Readonly<{
  left: Readonly<{ currentAssets: number; fixedAssets: number; debtExcess: number }>;
  right: Readonly<{ currentLiabilities: number; fixedLiabilities: number; netAssets: number }>;
  accounts: readonly AccountBalance[];
}>;

/** @hime5 watashi-mcp.balance-sheet.nothing */
const NOTHING = 0;

const balanceOf = (position: AccountPosition): AccountBalance => {
  const moved = position.movement * directionOf(position.class);
  return {
    id: position.id,
    name: position.name,
    class: position.class,
    amount: Option.match(position.snapshot, {
      onNone: () => moved,
      onSome: ({ balance }) => balance + moved,
    }),
    basis: Option.match(position.snapshot, {
      onNone: (): Basis => "transactions",
      onSome: (): Basis => "snapshot",
    }),
  };
};

const sumOf =
  (accounts: readonly AccountBalance[]) =>
  (accountClass: AccountClass): number =>
    pipe(
      accounts,
      Arr.filter((account) => account.class === accountClass),
      Arr.map(({ amount }) => amount),
      Num.sumAll,
    );

export const balanceSheet = (positions: readonly AccountPosition[]): BalanceSheet => {
  const accounts = pipe(positions, Arr.map(balanceOf));
  const sum = sumOf(accounts);
  const assets = sum(ACCOUNT_CLASS.currentAsset) + sum(ACCOUNT_CLASS.fixedAsset);
  const liabilities = sum(ACCOUNT_CLASS.currentLiability) + sum(ACCOUNT_CLASS.fixedLiability);
  const net = assets - liabilities;
  return {
    left: {
      currentAssets: sum(ACCOUNT_CLASS.currentAsset),
      fixedAssets: sum(ACCOUNT_CLASS.fixedAsset),
      debtExcess: Math.max(-net, NOTHING),
    },
    right: {
      currentLiabilities: sum(ACCOUNT_CLASS.currentLiability),
      fixedLiabilities: sum(ACCOUNT_CLASS.fixedLiability),
      netAssets: Math.max(net, NOTHING),
    },
    accounts,
  };
};

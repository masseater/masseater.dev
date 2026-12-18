import type { PortalResult } from "#/result.ts";

/** @hime5 portal-protocol.money.flow-node-type */
export const FLOW_NODE_TYPE = {
  income: "income",
  incomeSub: "income-sub",
  total: "total",
  expense: "expense",
  expenseSub: "expense-sub",
} as const;

export type FlowNodeType = (typeof FLOW_NODE_TYPE)[keyof typeof FLOW_NODE_TYPE];

/** @hime5 portal-protocol.money.balance-sheet-section */
export const BALANCE_SHEET_SECTION = {
  currentAsset: "current-asset",
  fixedAsset: "fixed-asset",
  debtExcess: "debt-excess",
  currentLiability: "current-liability",
  fixedLiability: "fixed-liability",
  netAssets: "net-assets",
} as const;

export type BalanceSheetSection =
  (typeof BALANCE_SHEET_SECTION)[keyof typeof BALANCE_SHEET_SECTION];

/** @hime5 portal-protocol.money.portal-rpc */
export interface MoneyPortalRpc extends Rpc.WorkerEntrypointBranded {
  read: (input: unknown) => Promise<PortalResult>;
}

import { Schema } from "effect";

/** @hime5 portal.money.money.month */
const Month = Schema.String.check(Schema.isPattern(/^\d{4}-(?:0[1-9]|1[0-2])$/u));

/** @hime5 portal.money.money.period-input */
export const PeriodInput = Schema.Struct({
  from: Schema.optional(Month),
  to: Schema.optional(Month),
});

/** @hime5 portal.money.money.period */
const Period = Schema.Struct({ from: Month, to: Month });

/** @hime5 portal.money.money.transactions-input */
export const TransactionsInput = Schema.Struct({
  from: Month,
  to: Month,
  cursor: Schema.optional(Schema.String),
  account: Schema.optional(Schema.String),
  category: Schema.optional(Schema.String),
});

/** @hime5 portal.money.node-types */
const NODE_TYPES = ["income", "income-sub", "total", "expense", "expense-sub"] as const;

/** @hime5 portal.money.money.flow-node */
const FlowNode = Schema.Struct({
  id: Schema.String,
  label: Schema.String,
  nodeType: Schema.Literals(NODE_TYPES),
});

/** @hime5 portal.money.money.flow-link */
const FlowLink = Schema.Struct({
  source: Schema.String,
  target: Schema.String,
  value: Schema.Finite,
});

/** @hime5 portal.money.money.money-flow */
export const MoneyFlow = Schema.Struct({
  nodes: Schema.Array(FlowNode),
  links: Schema.Array(FlowLink),
  income: Schema.Finite,
  expense: Schema.Finite,
});

/** @hime5 portal.money.money.month-total */
export const MonthTotal = Schema.Struct({
  month: Schema.String,
  income: Schema.Finite,
  expense: Schema.Finite,
  balance: Schema.Finite,
});

/** @hime5 portal.money.money.account-balance */
const AccountBalance = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  class: Schema.String,
  amount: Schema.Finite,
  basis: Schema.String,
});

/** @hime5 portal.money.money.balance-sheet */
export const BalanceSheet = Schema.Struct({
  left: Schema.Struct({
    currentAssets: Schema.Finite,
    fixedAssets: Schema.Finite,
    debtExcess: Schema.Finite,
  }),
  right: Schema.Struct({
    currentLiabilities: Schema.Finite,
    fixedLiabilities: Schema.Finite,
    netAssets: Schema.Finite,
  }),
  accounts: Schema.Array(AccountBalance),
});

/** @hime5 portal.money.money.settings */
export const Settings = Schema.Struct({
  accounts: Schema.Array(Schema.Struct({ id: Schema.String, name: Schema.String })),
  categories: Schema.Array(Schema.Struct({ id: Schema.String, label: Schema.String })),
});

/** @hime5 portal.money.money.transaction */
const Transaction = Schema.Struct({
  id: Schema.Int,
  accountId: Schema.String,
  date: Schema.String,
  amount: Schema.Finite,
  description: Schema.String,
  memo: Schema.NullOr(Schema.String),
  category: Schema.String,
  label: Schema.NullOr(Schema.String),
});

/** @hime5 portal.money.money.transaction-page */
export const TransactionPage = Schema.Struct({
  transactions: Schema.Array(Transaction),
  next: Schema.NullOr(Schema.String),
});

/** @hime5 portal.money.money.overview */
export const Overview = Schema.Struct({
  period: Period,
  asOf: Schema.String,
  flow: MoneyFlow,
  months: Schema.Array(MonthTotal),
  sheet: BalanceSheet,
  settings: Settings,
});

export type TransactionValue = typeof Transaction.Type;

export type AccountBalanceValue = typeof AccountBalance.Type;

export type FlowNodeValue = typeof FlowNode.Type;

export type PeriodInputValue = typeof PeriodInput.Type;

export type TransactionsInputValue = typeof TransactionsInput.Type;

export type PeriodValue = typeof Period.Type;

export type MoneyFlowValue = typeof MoneyFlow.Type;

export type MonthTotalValue = typeof MonthTotal.Type;

export type BalanceSheetValue = typeof BalanceSheet.Type;

export type SettingsValue = typeof Settings.Type;

export type TransactionPageValue = typeof TransactionPage.Type;

export type OverviewValue = typeof Overview.Type;

import { BALANCE_SHEET_SECTION } from "@masseater.dev/portal-protocol";
import type { Mark, Series } from "@r_masseater/plover/ui";

type MarkShape = NonNullable<Parameters<typeof Mark>[1]["shape"]>;

type RegisteredSeries = Parameters<typeof Series>[1]["series"];

type BalanceSheetSection = (typeof BALANCE_SHEET_SECTION)[keyof typeof BALANCE_SHEET_SECTION];

/**
 * @hime5 portal.money-page.sheet-chart.sheet-series
 * @stability experimental
 */
export type SheetSeries = Readonly<{ series: RegisteredSeries; shape: MarkShape }>;

/**
 * @hime5 portal.sheet-chart.sheet-series
 * @stability experimental
 */
export const SHEET_SERIES: Readonly<Record<BalanceSheetSection, SheetSeries>> = {
  "debt-excess": { series: "expense-line", shape: "stroke" },
  "net-assets": { series: "net-assets", shape: "fill" },
  "fixed-asset": { series: "asset-fixed", shape: "fill" },
  "fixed-liability": { series: "liability-fixed", shape: "fill" },
  "current-asset": { series: "asset-current", shape: "fill" },
  "current-liability": { series: "liability-current", shape: "fill" },
};

/**
 * @hime5 portal.sheet-chart.stack-order
 * @stability experimental
 */
export const STACK_ORDER: readonly BalanceSheetSection[] = [
  BALANCE_SHEET_SECTION.debtExcess,
  BALANCE_SHEET_SECTION.netAssets,
  BALANCE_SHEET_SECTION.fixedAsset,
  BALANCE_SHEET_SECTION.fixedLiability,
  BALANCE_SHEET_SECTION.currentAsset,
  BALANCE_SHEET_SECTION.currentLiability,
];

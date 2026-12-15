import type { MarkShape, RegisteredSeries } from "@masseater.dev/plover/ui";

import type { BlockTone } from "./sheet.ts";

/**
 * @hime5 portal.money-page.sheet-chart.sheet-series
 * @stability experimental
 */
export type SheetSeries = Readonly<{ series: RegisteredSeries; shape: MarkShape }>;

/**
 * @hime5 portal.sheet-chart.sheet-series
 * @stability experimental
 */
export const SHEET_SERIES: Readonly<Record<BlockTone, SheetSeries>> = {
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
export const STACK_ORDER: readonly BlockTone[] = [
  "debt-excess",
  "net-assets",
  "fixed-asset",
  "fixed-liability",
  "current-asset",
  "current-liability",
];

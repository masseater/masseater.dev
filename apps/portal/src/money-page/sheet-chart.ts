import type { LocalizedText } from "@masseater.dev/plover";

import { messages } from "#/config/index.ts";

import type { BlockTone } from "./sheet.ts";

/**
 * @hime5 portal.money-page.sheet-chart.sheet-series
 * @stability experimental
 */
export type SheetSeries = Readonly<{
  tone: BlockTone;
  label: () => LocalizedText;
  fill: string;
  stroke: string;
}>;

/** @hime5 portal.sheet-chart.no-stroke */
const NO_STROKE = "none";

/**
 * @hime5 portal.sheet-chart.sheet-series
 * @stability experimental
 */
export const SHEET_SERIES: readonly SheetSeries[] = [
  {
    tone: "debt-excess",
    label: () => messages.text("sheetDebtExcess"),
    fill: "var(--card)",
    stroke: "var(--expense-strong)",
  },
  {
    tone: "net-assets",
    label: () => messages.text("sheetNetAssets"),
    fill: "var(--net-assets)",
    stroke: NO_STROKE,
  },
  {
    tone: "fixed-asset",
    label: () => messages.text("sheetFixedAssets"),
    fill: "var(--asset-fixed)",
    stroke: NO_STROKE,
  },
  {
    tone: "fixed-liability",
    label: () => messages.text("sheetFixedLiabilities"),
    fill: "var(--liability-fixed)",
    stroke: NO_STROKE,
  },
  {
    tone: "current-asset",
    label: () => messages.text("sheetCurrentAssets"),
    fill: "var(--asset-current)",
    stroke: NO_STROKE,
  },
  {
    tone: "current-liability",
    label: () => messages.text("sheetCurrentLiabilities"),
    fill: "var(--liability-current)",
    stroke: NO_STROKE,
  },
];

import type { BlockTone } from "./sheet.ts";

/** @hime5 portal.money-page.sheet-chart.sheet-series */
export type SheetSeries = Readonly<{
  tone: BlockTone;
  label: string;
  fill: string;
  stroke: string;
}>;

/** @hime5 portal.sheet-chart.no-stroke */
const NO_STROKE = "none";

/** @hime5 portal.sheet-chart.sheet-series */
export const SHEET_SERIES: readonly SheetSeries[] = [
  { tone: "debt-excess", label: "債務超過", fill: "var(--card)", stroke: "var(--expense-strong)" },
  { tone: "net-assets", label: "純資産", fill: "var(--net-assets)", stroke: NO_STROKE },
  { tone: "fixed-asset", label: "固定資産", fill: "var(--asset-fixed)", stroke: NO_STROKE },
  { tone: "fixed-liability", label: "固定負債", fill: "var(--liability-fixed)", stroke: NO_STROKE },
  { tone: "current-asset", label: "流動資産", fill: "var(--asset-current)", stroke: NO_STROKE },
  {
    tone: "current-liability",
    label: "流動負債",
    fill: "var(--liability-current)",
    stroke: NO_STROKE,
  },
];

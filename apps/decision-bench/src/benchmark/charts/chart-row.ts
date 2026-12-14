import type { Detail } from "#/benchmark/plot/index.ts";

/**
 * @hime5 decision-bench.chart-row.chart-row
 * @stability experimental
 */
export type ChartRow =
  | Readonly<{
      status: "interval";
      key: string;
      label: string;
      color: string;
      detail: Detail;
      ratio: number;
      interval: Readonly<{ lower: number; upper: number }>;
    }>
  | Readonly<{
      status: "point";
      key: string;
      label: string;
      color: string;
      ratio: number;
      detail: Detail;
    }>
  | Readonly<{ status: "unsupported"; key: string; label: string }>;

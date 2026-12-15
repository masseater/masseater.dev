import type { ModelSeries } from "#/benchmark/model-color.ts";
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
      tint: ModelSeries;
      detail: Detail;
      ratio: number;
      interval: Readonly<{ lower: number; upper: number }>;
    }>
  | Readonly<{
      status: "point";
      key: string;
      label: string;
      tint: ModelSeries;
      ratio: number;
      detail: Detail;
    }>
  | Readonly<{ status: "unsupported"; key: string; label: string }>;

import { Array as Arr, pipe } from "effect";

import { summary } from "./summary.ts";

/** @hime5 decision-bench.model-color.series */
const SERIES = [
  "model-1",
  "model-2",
  "model-3",
  "model-4",
  "model-5",
  "model-6",
  "model-7",
  "model-8",
  "model-9",
  "model-10",
  "model-11",
  "model-12",
  "model-13",
  "model-14",
  "model-15",
  "model-16",
] as const;

/**
 * @hime5 decision-bench.model-color.model-series
 * @stability experimental
 */
export type ModelSeries = (typeof SERIES)[number];

/** @hime5 decision-bench.model-color.fallback */
const FALLBACK: ModelSeries = "model-1";

const seriesAt = (order: number): ModelSeries => SERIES[order % SERIES.length] ?? FALLBACK;

/** @hime5 decision-bench.model-color.colors */
const colors: ReadonlyMap<string, ModelSeries> = new Map(
  pipe(
    summary.models,
    Arr.map(({ model }, order) => [model, seriesAt(order)]),
  ),
);

export const tintOf = (model: string): ModelSeries => colors.get(model) ?? FALLBACK;

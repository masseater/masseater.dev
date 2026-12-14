import { Array as Arr, pipe, Number as Num } from "effect";

import { displayLabel } from "#/benchmark/display-label.ts";
import { toPercentPoints } from "#/benchmark/format.ts";
import { colorOf } from "#/benchmark/model-color.ts";
import { ORIGIN } from "#/benchmark/plot/index.ts";
import type { Domain } from "#/benchmark/plot/index.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";
import { messages } from "#/config/index.ts";

import { placeLabels } from "./label-placement.ts";
import type { LabelSpot } from "./label-placement.ts";
import { taskDetail } from "./model-detail.ts";
import type { Axis, ScatterPoint } from "./score-scatter-model.ts";

/** @hime5 decision-bench.scatter-points.headroom */
const HEADROOM = 1.3;

/** @hime5 decision-bench.scatter-points.latency-step */
const LATENCY_STEP = 100;

/** @hime5 decision-bench.scatter-points.min-cost-usd */
const MIN_COST_USD = 0.1;

/** @hime5 decision-bench.scatter-points.cost-digits */
const COST_DIGITS = 3;

/** @hime5 decision-bench.scatter-points.cost-step */
const COST_STEP = 10;

/** @hime5 decision-bench.scatter-points.unit */
const UNIT = 1;

/** @hime5 decision-bench.scatter-points.plot-width */
const PLOT_WIDTH = 330;

/** @hime5 decision-bench.scatter-points.plot-height */
const PLOT_HEIGHT = 170;

/** @hime5 decision-bench.scatter-points.no-spot */
const NO_SPOT: LabelSpot = { dx: ORIGIN, dy: ORIGIN, ring: "near" };

/**
 * @hime5 decision-bench.scatter-points.latency-axis
 * @stability experimental
 */
export const LATENCY_AXIS: Axis = {
  name: "p50 ms",
  title: () => messages.text("skillByLatency"),
  upper: (max) => Math.ceil((max * HEADROOM) / LATENCY_STEP) * LATENCY_STEP,
  format: String,
};

/**
 * @hime5 decision-bench.scatter-points.cost-axis
 * @stability experimental
 */
export const COST_AXIS: Axis = {
  name: "USD",
  title: () => messages.text("skillByCost"),
  upper: (max) => Math.max(Math.ceil(max * HEADROOM * COST_STEP) / COST_STEP, MIN_COST_USD),
  format: (value) => `$${Num.round(value, COST_DIGITS)}`,
};

/**
 * @hime5 decision-bench.scatter-points.scatter-plot
 * @stability experimental
 */
export type ScatterPlot = Readonly<{ points: readonly ScatterPoint[]; domain: Domain }>;

const spotsOf = ({
  entries,
  measureOf,
  upper,
}: Readonly<{
  entries: readonly TaskEntry[];
  measureOf: (entry: TaskEntry) => number;
  upper: number;
}>): readonly LabelSpot[] =>
  placeLabels(
    pipe(
      entries,
      Arr.map((entry) => {
        const interval = entry.result.test.skillInterval;
        return {
          across: (measureOf(entry) / upper) * PLOT_WIDTH,
          down: (UNIT - entry.result.test.skill) * PLOT_HEIGHT,
          whiskerTop: (UNIT - interval.upper) * PLOT_HEIGHT,
          whiskerBottom: (UNIT - interval.lower) * PLOT_HEIGHT,
        };
      }),
    ),
  );

/** @stability experimental */
export const scatterPlot = ({
  entries: all,
  axis,
  measureOf,
}: Readonly<{
  entries: readonly TaskEntry[];
  axis: Axis;
  measureOf: (entry: TaskEntry) => number;
}>): ScatterPlot => {
  const entries = pipe(
    all,
    Arr.filter(({ result }) => result.support === "supported"),
  );
  const measures = pipe(
    entries,
    Arr.map((entry) => measureOf(entry)),
  );
  const upper = axis.upper(Math.max(ORIGIN, ...measures));
  const spots = spotsOf({ entries, measureOf, upper });
  const points = pipe(
    entries,
    Arr.map((entry, index) => {
      const interval = entry.result.test.skillInterval;
      return {
        key: entry.model.model,
        label: displayLabel(entry),
        color: colorOf(entry.model.model),
        detail: taskDetail(entry),
        mark: String(entry.mark),
        spot: spots[index] ?? NO_SPOT,
        measure: measureOf(entry),
        skill: toPercentPoints(entry.result.test.skill),
        lower: toPercentPoints(interval.lower),
        upper: toPercentPoints(interval.upper),
      };
    }),
  );
  return { points, domain: [ORIGIN, upper] };
};

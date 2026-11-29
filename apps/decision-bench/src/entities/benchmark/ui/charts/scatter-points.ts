import { Array as Arr, pipe } from "effect";

import { toPercentPoints } from "#/entities/benchmark/lib/format.ts";
import { displayLabel } from "#/entities/benchmark/model/display-label.ts";
import { colorOf } from "#/entities/benchmark/model/model-color.ts";
import type { TaskEntry } from "#/entities/benchmark/model/ranking.ts";
import { ORIGIN } from "#/entities/benchmark/ui/plot/index.ts";
import type { Domain } from "#/entities/benchmark/ui/plot/index.ts";

import { placeLabels } from "./label-placement.ts";
import type { LabelSpot } from "./label-placement.ts";
import { taskDetail } from "./model-detail.ts";
import type { Axis, ScatterPoint } from "./score-scatter-model.ts";

const HEADROOM = 1.3;
const LATENCY_STEP = 100;
const MIN_COST_USD = 0.1;
const COST_PRECISION = 1000;
const COST_STEP = 10;

const UNIT = 1;
const PLOT_WIDTH = 330;
const PLOT_HEIGHT = 170;
const NO_SPOT: LabelSpot = { dx: ORIGIN, dy: ORIGIN, ring: "near" };

export const LATENCY_AXIS: Axis = {
  name: "p50 ms",
  upper: (max) => Math.ceil((max * HEADROOM) / LATENCY_STEP) * LATENCY_STEP,
  format: String,
};

export const COST_AXIS: Axis = {
  name: "USD",
  upper: (max) => Math.max(Math.ceil(max * HEADROOM * COST_STEP) / COST_STEP, MIN_COST_USD),
  format: (value) => `$${Math.round(value * COST_PRECISION) / COST_PRECISION}`,
};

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

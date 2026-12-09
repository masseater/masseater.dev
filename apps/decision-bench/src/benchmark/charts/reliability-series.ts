import { Array as Arr, Option, pipe } from "effect";

import { displayLabel } from "#/benchmark/display-label.ts";
import { pointsOf, toPercentPoints } from "#/benchmark/format.ts";
import { colorOf } from "#/benchmark/model-color.ts";
import { FULL_PERCENT } from "#/benchmark/plot/index.ts";
import type { Detail, Domain } from "#/benchmark/plot/index.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";

/** @hime5 decision-bench.reliability-series.point */
export type ReliabilityPoint = Readonly<{
  key: string;
  confidence: number;
  accuracy: number;
  count: number;
}>;

/** @hime5 decision-bench.reliability-series.series */
export type Series = Readonly<{
  model: string;
  name: string;
  color: string;
  points: readonly ReliabilityPoint[];
}>;

/** @hime5 decision-bench.reliability-series.emphasis */
export type Emphasis = "plain" | "focused" | "faded";

/** @hime5 decision-bench.reliability-series.tick-step */
const TICK_STEP = 10;

/** @hime5 decision-bench.reliability-series.last-tick */
const LAST_TICK = 1;

export const seriesOf = (entries: readonly TaskEntry[]): readonly Series[] =>
  pipe(
    entries,
    Arr.flatMap((entry) => {
      const { calibration } = entry.result.test;
      if (calibration.status === "unavailable") {
        return [];
      }
      const { model } = entry.model;
      return [
        {
          model,
          name: `${entry.mark} ${displayLabel(entry)}`,
          color: colorOf(model),
          points: pipe(
            calibration.curve,
            Arr.map((bin, index) => ({
              key: `${model}#${index}`,
              confidence: toPercentPoints(bin.meanPredicted),
              accuracy: toPercentPoints(bin.observedFrequency),
              count: bin.count,
            })),
          ),
        },
      ];
    }),
  );

export const confidenceDomain = (series: readonly Series[]): Domain => {
  const lowest = Math.min(
    FULL_PERCENT,
    ...pipe(
      series,
      Arr.flatMap(({ points }) =>
        pipe(
          points,
          Arr.map(({ confidence }) => confidence),
        ),
      ),
    ),
  );
  return [Math.floor(lowest / TICK_STEP) * TICK_STEP, FULL_PERCENT];
};

export const confidenceTicks = ([lowest, highest]: Domain): readonly number[] =>
  Array.from(
    { length: (highest - lowest) / TICK_STEP + LAST_TICK },
    (_tick, index) => lowest + index * TICK_STEP,
  );

export const emphasisOf = ({
  focus,
  model,
}: Readonly<{ focus: Option.Option<string>; model: string }>): Emphasis =>
  Option.match(focus, {
    onNone: () => "plain",
    onSome: (focused) => {
      if (focused === model) {
        return "focused";
      }
      return "faded";
    },
  });

export const pointDetail = ({
  series,
  point,
}: Readonly<{ series: Series; point: ReliabilityPoint }>): Detail => ({
  title: series.name,
  rows: [
    { name: "確信度", value: `${pointsOf(point.confidence)}%` },
    { name: "実際の正解率", value: `${pointsOf(point.accuracy)}%` },
    { name: "件数", value: String(point.count) },
  ],
});

export const describe = (series: readonly Series[]): string =>
  pipe(
    series,
    Arr.map(
      ({ name, points }) =>
        `${name}: ${pipe(
          points,
          Arr.map(
            ({ confidence, accuracy, count }) =>
              `確信度 ${pointsOf(confidence)}% で正解率 ${pointsOf(accuracy)}%（${count} 件）`,
          ),
          Arr.join("、"),
        )}`,
    ),
    Arr.join("。"),
  );

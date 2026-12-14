import { formatList, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";

import { pointsOf } from "#/benchmark/format.ts";
import type { ModelSeries } from "#/benchmark/model-color.ts";
import type { Detail } from "#/benchmark/plot/index.ts";
import { messages } from "#/config/index.ts";

import type { LabelSpot } from "./label-placement.ts";

/**
 * @hime5 decision-bench.score-scatter-model.scatter-point
 * @stability experimental
 */
export type ScatterPoint = Readonly<{
  key: string;
  label: string;
  mark: string;
  spot: LabelSpot;
  measure: number;
  skill: number;
  lower: number;
  upper: number;
  tint: ModelSeries;
  detail: Detail;
}>;

/**
 * @hime5 decision-bench.score-scatter-model.axis
 * @stability experimental
 */
export type Axis = Readonly<{
  name: string;
  title: () => LocalizedText;
  upper: (dataMax: number) => number;
  format: (value: number) => string;
}>;

/** @hime5 decision-bench.score-scatter-model.sentences */
const SENTENCES: Intl.ListFormatOptions = { type: "unit", style: "narrow" };

/** @stability experimental */
export const describe = ({
  title,
  points,
  axis,
}: Readonly<{
  title: LocalizedText;
  points: readonly ScatterPoint[];
  axis: Axis;
}>): LocalizedText =>
  pipe(
    points,
    Arr.map(({ label, measure, skill }) =>
      messages.text("scatterPoint", {
        model: label,
        axis: axis.name,
        value: axis.format(measure),
        skill: pointsOf(skill),
      }),
    ),
    (sentences) => messages.text("chartLabel", { title, body: formatList(sentences, SENTENCES) }),
  );

/** @stability experimental */
export const axisLabels = (
  axis: Axis,
): Readonly<{ bottom: LocalizedText; left: LocalizedText }> => ({
  bottom: verbatim(axis.name),
  left: verbatim("skill"),
});

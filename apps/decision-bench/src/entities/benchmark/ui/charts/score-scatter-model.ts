import { Array as Arr, pipe } from "effect";

import { pointsOf } from "#/entities/benchmark/lib/format.ts";
import type { Detail } from "#/entities/benchmark/ui/plot/index.ts";

import type { LabelSpot } from "./label-placement.ts";

export type ScatterPoint = Readonly<{
  key: string;
  label: string;
  mark: string;
  spot: LabelSpot;
  measure: number;
  skill: number;
  lower: number;
  upper: number;
  color: string;
  detail: Detail;
}>;

export type Axis = Readonly<{
  name: string;
  upper: (dataMax: number) => number;
  format: (value: number) => string;
}>;

export const describe = ({
  points,
  axis,
}: Readonly<{ points: readonly ScatterPoint[]; axis: Axis }>): string =>
  pipe(
    points,
    Arr.map(
      ({ label, measure, skill }) =>
        `${label} ${axis.name} ${axis.format(measure)}、skill ${pointsOf(skill)}`,
    ),
    Arr.join("。"),
  );

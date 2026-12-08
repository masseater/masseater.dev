import { ticks } from "d3-array";

import { FULL_PERCENT } from "./chart-style.ts";

export type Domain = readonly [number, number];

const TICK_COUNT = 5;

export const across =
  ([lowest, highest]: Domain) =>
  (value: number): number =>
    ((value - lowest) / (highest - lowest)) * FULL_PERCENT;

export const down =
  (domain: Domain) =>
  (value: number): number =>
    FULL_PERCENT - across(domain)(value);

export const percentOf = (value: number): string => `${value}%`;

export const ticksOf = ([lowest, highest]: Domain): readonly number[] =>
  ticks(lowest, highest, TICK_COUNT);

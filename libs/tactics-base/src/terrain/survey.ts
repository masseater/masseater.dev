import { MathUtils } from "three";
import type { Vector3 } from "three";

import { hash, valueNoise } from "#/hash.ts";
import { axialOf, spotOf } from "#/hex.ts";
import type { Cell } from "#/hex.ts";

/** @hime5 tactics-base.survey.city */
export const CITY = {
  plaza: 13.5,
  apron: 19,
  inner: 44,
  disc: 64,
  shore: 62.8,
  ring: 118,
  middle: 200,
  edge: 320,
  quay: 27,
  rail: -11,
} as const;

/** @hime5 tactics-base.survey.sector */
export const SECTOR = { seaEnd: 215, woodEnd: 264, quarter: 90, turn: 360 } as const;

/** @hime5 tactics-base.survey.sea-start */
export const SEA_START = SECTOR.quarter + MathUtils.radToDeg(Math.asin(CITY.quay / CITY.shore));

/** @hime5 tactics-base.survey.street */
const STREET = { columns: 4, rises: 5, none: 0 } as const;

/** @hime5 tactics-base.survey.roll */
const ROLL = { columns: 17, shift: 3, rows: 29, lift: 11 } as const;

/** @hime5 tactics-base.survey.park */
const PARK = { scale: 0.16, east: 80, south: 20 } as const;

/** @hime5 tactics-base.survey.density */
const DENSITY = { scale: 0.035, east: 31, south: 57, floor: 0.68, gain: 5 } as const;

/** @hime5 tactics-base.survey.core */
const CORE = {
  east: 0.6,
  south: 0.8,
  floor: 0.8,
  gain: 6,
  nearest: 1,
  fade: 88,
  span: 30,
} as const;

/** @hime5 tactics-base.survey.unit */
const UNIT = { low: 0, high: 1 } as const;

/** @hime5 tactics-base.survey.survey */
export type Survey = Readonly<{
  cell: Cell;
  spot: Vector3;
  reach: number;
  rise: number;
  roll: number;
  bearing: number;
  street: boolean;
  park: number;
  density: number;
  skyline: number;
  suburb: number;
}>;

export const bearingOf = (spot: Vector3): number =>
  MathUtils.euclideanModulo(MathUtils.radToDeg(Math.atan2(spot.x, spot.z)), SECTOR.turn);

const unit = (value: number): number => MathUtils.clamp(value, UNIT.low, UNIT.high);

const coreOf = (spot: Vector3, reach: number): number => {
  const toward = (spot.x * CORE.east + spot.z * CORE.south) / Math.max(reach, CORE.nearest);
  return unit((toward - CORE.floor) * CORE.gain);
};

const isStreet = (column: number, rise: number): boolean =>
  MathUtils.euclideanModulo(column, STREET.columns) === STREET.none ||
  MathUtils.euclideanModulo(rise, STREET.rises) === STREET.none;

export const surveyOf = (cell: Cell): Survey => {
  const spot = spotOf(cell);
  const reach = Math.hypot(spot.x, spot.z);
  const { rise } = axialOf(cell);
  const density = valueNoise(
    spot.x * DENSITY.scale + DENSITY.east,
    spot.z * DENSITY.scale + DENSITY.south,
  );
  return {
    cell,
    spot,
    reach,
    rise,
    roll: hash(cell.column * ROLL.columns + ROLL.shift, cell.row * ROLL.rows + ROLL.lift),
    bearing: bearingOf(spot),
    street: isStreet(cell.column, rise),
    park: valueNoise(spot.x * PARK.scale + PARK.east, spot.z * PARK.scale + PARK.south),
    density,
    skyline: coreOf(spot, reach) * (UNIT.high - unit((reach - CORE.fade) / CORE.span)),
    suburb: unit((density - DENSITY.floor) * DENSITY.gain),
  };
};

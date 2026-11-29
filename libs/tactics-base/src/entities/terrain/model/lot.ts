import { Option } from "effect";
import { MathUtils } from "three";

import { roll, valueNoise } from "#/shared/lib/hash.ts";

import { CITY, SEA_START, SECTOR } from "./survey.ts";
import type { Survey } from "./survey.ts";
import { GROUND, SEA } from "./tile.ts";
import type { District, TileKind } from "./tile.ts";

export type Lot = Readonly<{
  kind: TileKind;
  level: number;
  district: District;
  grove: boolean;
  spread: number;
  jitter: number;
}>;

export type Rule = (survey: Survey) => Option.Option<Lot>;

const PLAIN = { level: GROUND, district: "open", grove: false, spread: 1, jitter: 0 } as const;
const PIER = { length: 12, west: 2, east: 10 } as const;
const SHORE = { scale: 0.15, seed: 4.2, middle: 0.5, sway: 6 } as const;
const ROADS = { column: 12, rise: 10, clear: 3 } as const;
const APRON = { salt: { columns: 3, shift: 7, rows: 5, lift: 1 }, concrete: 0.7 } as const;
const HARBOUR = {
  south: -15,
  west: -19,
  reach: 60,
  quayside: 2.6,
  cranes: 30,
  every: 5,
  slot: 1,
  concrete: 0.5,
  stacks: 0.38,
} as const;
const WOODS = { margin: 1, west: -19, south: -8 } as const;

export const lot = (kind: TileKind, extra: Partial<Lot>): Lot => ({ ...PLAIN, kind, ...extra });

export const plain = (kind: TileKind): Lot => lot(kind, {});

export const when = (met: boolean, make: () => Lot): Option.Option<Lot> => {
  if (met) {
    return Option.some(make());
  }
  return Option.none();
};

const isOpenSea = ({ spot, reach, bearing }: Survey): boolean => {
  if (reach > CITY.shore) {
    return bearing > SEA_START && bearing < SECTOR.seaEnd;
  }
  const sway = (valueNoise(reach * SHORE.scale, SHORE.seed) - SHORE.middle) * SHORE.sway;
  return spot.z < -CITY.quay && bearing < SECTOR.seaEnd + sway;
};

const plaza: Rule = (survey) => when(survey.reach <= CITY.plaza, () => plain("plaza"));

const pier: Rule = ({ cell, spot }) =>
  when(
    spot.z <= -CITY.quay &&
      spot.z > -CITY.quay - PIER.length &&
      (cell.column === PIER.west || cell.column === PIER.east),
    () => plain("concrete"),
  );

const sea: Rule = (survey) => when(isOpenSea(survey), () => lot("water", { level: SEA }));

const rail: Rule = (survey) => when(survey.rise === CITY.rail, () => plain("concrete"));

const roads: Rule = ({ cell, spot, rise }) =>
  when(
    (Math.abs(cell.column) === ROADS.column && spot.z > -CITY.quay + ROADS.clear) ||
      Math.abs(rise) === ROADS.rise,
    () => plain("asphalt"),
  );

const apronKind = (survey: Survey): TileKind => {
  if (roll(survey.cell, APRON.salt) > APRON.concrete) {
    return "concrete";
  }
  return "asphalt";
};

const apron: Rule = (survey) => when(survey.reach <= CITY.apron, () => plain(apronKind(survey)));

const quayside = ({ cell, spot }: Survey): Lot => {
  const crane =
    spot.x < HARBOUR.cranes &&
    MathUtils.euclideanModulo(cell.column, HARBOUR.every) === HARBOUR.slot;
  if (crane) {
    return lot("concrete", { district: "gantry" });
  }
  return plain("concrete");
};

const yardKind = (survey: Survey): TileKind => {
  if (survey.roll > HARBOUR.concrete) {
    return "concrete";
  }
  return "asphalt";
};

const yard = (survey: Survey): Lot => {
  if (survey.roll < HARBOUR.stacks) {
    return lot(yardKind(survey), { district: "yard" });
  }
  return plain(yardKind(survey));
};

const dock = (survey: Survey): Lot => {
  if (survey.spot.z < -CITY.quay + HARBOUR.quayside) {
    return quayside(survey);
  }
  return yard(survey);
};

const harbour: Rule = (survey) =>
  when(
    survey.spot.z < HARBOUR.south && survey.spot.x > HARBOUR.west && survey.reach < HARBOUR.reach,
    () => dock(survey),
  );

const isWoods = ({ spot, reach, bearing }: Survey): boolean => {
  if (reach > CITY.shore) {
    return bearing >= SECTOR.seaEnd - WOODS.margin && bearing < SECTOR.woodEnd;
  }
  return spot.x < WOODS.west && spot.z < WOODS.south;
};

const woods: Rule = (survey) => when(isWoods(survey), () => plain("grass"));

export const CORE_RULES: readonly Rule[] = [plaza, pier, sea, rail, roads, apron, harbour, woods];

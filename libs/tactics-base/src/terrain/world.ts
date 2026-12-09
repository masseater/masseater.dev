import { Array as Arr, Option, pipe } from "effect";
import { MathUtils, Vector3 } from "three";

import { roll } from "#/hash.ts";
import { cellKey } from "#/hex.ts";
import type { Cell } from "#/hex.ts";

import type { Lot } from "./lot.ts";
import type { Plan } from "./plan.ts";
import { CITY, surveyOf } from "./survey.ts";
import type { Survey } from "./survey.ts";
import { GROUND, heightOf, SEA } from "./tile.ts";
import type { Site, Terrain, Tile, TileKind } from "./tile.ts";
import { lotAt } from "./zoning.ts";

/** @hime5 tactics-base.world.root */
const ROOT = 3;

/** @hime5 tactics-base.world.margin */
const MARGIN = 1;

/** @hime5 tactics-base.world.step */
const STEP = { column: 1.5, row: Math.sqrt(ROOT) } as const;

/** @hime5 tactics-base.world.span */
const SPAN = {
  columns: Math.ceil(CITY.edge / STEP.column),
  rows: Math.ceil(CITY.edge / STEP.row) + MARGIN,
} as const;

/** @hime5 tactics-base.world.sparse */
const SPARSE = { columns: 2, rows: 2 } as const;

/** @hime5 tactics-base.world.sparser */
const SPARSER = { columns: 3, rows: 4 } as const;

/** @hime5 tactics-base.world.kept */
const KEPT = 0;

/** @hime5 tactics-base.world.dip */
const DIP = 0.1;

/** @hime5 tactics-base.world.half */
const HALF = 0.5;

/** @hime5 tactics-base.world.salt */
const SALT = {
  east: { columns: 7, shift: 1, rows: 3, lift: 5 },
  south: { columns: 3, shift: 8, rows: 7, lift: 2 },
  roll: { columns: 5, shift: 2, rows: 7, lift: 9 },
  spin: { columns: 11, shift: 4, rows: 3, lift: 8 },
} as const;

/** @hime5 tactics-base.world.plot */
type Plot = Readonly<{
  tile: Option.Option<Tile>;
  site: Option.Option<Site>;
  grove: Option.Option<Cell>;
}>;

/** @hime5 tactics-base.world.grid */
type Grid = Readonly<{ columns: number; rows: number }>;

const onGrid = ({ column, row }: Cell, grid: Grid): boolean =>
  MathUtils.euclideanModulo(column, grid.columns) === KEPT &&
  MathUtils.euclideanModulo(row, grid.rows) === KEPT;

const isKept = ({ cell, reach }: Survey): boolean => {
  if (reach > CITY.edge) {
    return false;
  }
  if (reach > CITY.middle) {
    return onGrid(cell, SPARSER);
  }
  if (reach > CITY.ring) {
    return onGrid(cell, SPARSE);
  }
  return true;
};

const topOf = (reach: number, kind: TileKind, level: number): number => {
  if (reach > CITY.disc) {
    return heightOf(GROUND);
  }
  if (kind === "water") {
    return heightOf(SEA) - DIP;
  }
  return heightOf(level);
};

const kindOf = (plan: Plan, key: string, lot: Lot): TileKind => {
  const fallback = pipe(
    Option.fromNullishOr(plan.levels.get(key)),
    Option.match({ onNone: (): TileKind => lot.kind, onSome: (): TileKind => "plaza" }),
  );
  return pipe(
    Option.fromNullishOr(plan.kinds.get(key)),
    Option.getOrElse(() => fallback),
  );
};

const siteOf = (survey: Survey, lot: Lot, height: number): Option.Option<Site> => {
  if (lot.district === "open") {
    return Option.none();
  }
  const { cell, spot } = survey;
  return Option.some({
    at: new Vector3(
      spot.x + (roll(cell, SALT.east) - HALF) * lot.jitter,
      height,
      spot.z + (roll(cell, SALT.south) - HALF) * lot.jitter,
    ),
    district: lot.district,
    spread: lot.spread,
    roll: roll(cell, SALT.roll),
    spin: roll(cell, SALT.spin),
  });
};

const groveOf = (survey: Survey, lot: Lot): Option.Option<Cell> => {
  if (lot.grove) {
    return Option.some(survey.cell);
  }
  return Option.none();
};

const plotOf =
  (plan: Plan) =>
  (survey: Survey): Plot => {
    const { cell, spot, reach } = survey;
    const key = cellKey(cell);
    const lot = lotAt(survey);
    const fixed = plan.kinds.has(key) || plan.levels.has(key);
    const kind = kindOf(plan, key, lot);
    const level = pipe(
      Option.fromNullishOr(plan.levels.get(key)),
      Option.getOrElse(() => lot.level),
    );
    const height = topOf(reach, kind, level);
    const tile: Tile = {
      cell,
      kind,
      level,
      top: new Vector3(spot.x, height, spot.z),
      fixed,
      reach,
    };
    return {
      tile: Option.liftPredicate(tile, () => reach <= CITY.disc),
      site: Option.flatMap(
        Option.liftPredicate(lot, () => !fixed),
        (free) => siteOf(survey, free, height),
      ),
      grove: groveOf(survey, lot),
    };
  };

const columnOf = (column: number): readonly Survey[] =>
  pipe(
    Arr.range(-SPAN.rows, SPAN.rows),
    Arr.map((row) => surveyOf({ column, row })),
    Arr.filter(isKept),
  );

const keyed = (tile: Tile): readonly [string, Tile] => [cellKey(tile.cell), tile];

export const surveyTerrain = (plan: Plan): Terrain => {
  const plots = pipe(
    Arr.range(-SPAN.columns, SPAN.columns),
    Arr.flatMap(columnOf),
    Arr.map(plotOf(plan)),
  );
  const tiles = pipe(
    plots,
    Arr.map((plot) => plot.tile),
    Arr.getSomes,
    Arr.map(keyed),
  );
  return {
    tiles: new Map(tiles),
    sites: pipe(
      plots,
      Arr.map((plot) => plot.site),
      Arr.getSomes,
    ),
    groves: pipe(
      plots,
      Arr.map((plot) => plot.grove),
      Arr.getSomes,
    ),
  };
};

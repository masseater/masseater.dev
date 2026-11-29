import { Array as Arr, Option, pipe } from "effect";
import { MathUtils, Vector3 } from "three";

import { roll } from "#/shared/lib/hash.ts";
import { cellKey, cellNear } from "#/shared/lib/hex.ts";
import type { Cell } from "#/shared/lib/hex.ts";

import type { Lot } from "./lot.ts";
import type { Plan } from "./plan.ts";
import { CITY, surveyOf } from "./survey.ts";
import type { Survey } from "./survey.ts";
import { GROUND, heightOf, SEA } from "./tile.ts";
import type { Site, Terrain, Tile, TileKind } from "./tile.ts";
import { lotAt } from "./zoning.ts";

const ROOT = 3;
const MARGIN = 1;
const STEP = { column: 1.5, row: Math.sqrt(ROOT) } as const;
const SPAN = {
  columns: Math.ceil(CITY.edge / STEP.column),
  rows: Math.ceil(CITY.edge / STEP.row) + MARGIN,
} as const;
const SPARSE = { columns: 2, rows: 2 } as const;
const SPARSER = { columns: 3, rows: 4 } as const;
const KEPT = 0;
const DIP = 0.1;
const HALF = 0.5;
const NEAR = { reach: 1.3, around: 1 } as const;
const SALT = {
  east: { columns: 7, shift: 1, rows: 3, lift: 5 },
  south: { columns: 3, shift: 8, rows: 7, lift: 2 },
  roll: { columns: 5, shift: 2, rows: 7, lift: 9 },
  spin: { columns: 11, shift: 4, rows: 3, lift: 8 },
} as const;

type Plot = Readonly<{
  tile: Option.Option<Tile>;
  site: Option.Option<Site>;
  grove: Option.Option<Cell>;
}>;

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

const around = (center: number): readonly number[] =>
  Arr.range(center - NEAR.around, center + NEAR.around);

const neighbours = (spot: Vector3): readonly Cell[] => {
  const base = cellNear(spot);
  return pipe(
    around(base.column),
    Arr.flatMap((column) => {
      const { row } = cellNear(new Vector3(column * STEP.column, spot.y, spot.z));
      return Arr.map(around(row), (each) => ({ column, row: each }));
    }),
  );
};

const isNear = (spot: Vector3, top: Vector3): boolean =>
  top.distanceToSquared(new Vector3(spot.x, top.y, spot.z)) < NEAR.reach;

const heightNear =
  (terrain: Terrain, spot: Vector3) =>
  (cell: Cell): number => {
    const tile = terrain.tiles.get(cellKey(cell));
    return pipe(
      Option.fromNullishOr(tile),
      Option.filter(({ top }) => isNear(spot, top)),
      Option.match({ onNone: () => SEA, onSome: ({ top }) => top.y }),
    );
  };

export const groundAt = (terrain: Terrain, spot: Vector3): number => {
  const reading = heightNear(terrain, spot);
  const heights = pipe(neighbours(spot), Arr.map(reading));
  return Math.max(SEA, ...heights);
};

import { Array as Arr, pipe } from "effect";
import { Color, Group, Matrix4, Quaternion, Vector3 } from "three";
import type { InstancedMesh } from "three";

import { crowdOf } from "#/crowd.ts";
import type { Member } from "#/crowd.ts";
import { hash } from "#/hash.ts";
import type { Cell } from "#/hex.ts";
import { spotOf } from "#/hex.ts";
import { geometryOf } from "#/mesh.ts";
import type { Paints } from "#/paints.ts";
import props from "#/scenery/props.json";
import { CITY, GROUND, heightOf } from "#/terrain/index.ts";
import type { Terrain, Tile } from "#/terrain/index.ts";

/** @hime5 tactics-base.greenery.first */
const FIRST = 0;

/** @hime5 tactics-base.greenery.second */
const SECOND = 1;

/** @hime5 tactics-base.greenery.pair */
const PAIR = [FIRST, SECOND] as const;

/** @hime5 tactics-base.greenery.tree */
const TREE = {
  east: 7,
  south: 11,
  half: 0.5,
  size: { rows: 5, lift: 3 },
  town: { base: 0.8, spread: 0.6 },
  grove: { base: 0.9, spread: 0.8 },
} as const;

/** @hime5 tactics-base.greenery.lamp */
const LAMP = {
  odds: { columns: 13, shift: 5, rows: 7, lift: 2, floor: 0.5 },
  side: { rows: 3, lift: 1, steps: 6, half: 2 },
  reach: 0.86,
  size: 1,
} as const;

/** @hime5 tactics-base.greenery.white */
const WHITE = "#ffffff";

/** @hime5 tactics-base.greenery.growth */
type Growth = Readonly<{ base: number; spread: number }>;

const memberAt = (at: Vector3, size: number): Member => ({
  matrix: new Matrix4().compose(at, new Quaternion(), new Vector3(size, size, size)),
  tint: new Color(WHITE),
});

const treesAt =
  (growth: Growth) =>
  ({ column, row }: Cell, ground: Vector3): readonly Member[] =>
    pipe(
      PAIR,
      Arr.map((index) => {
        const at = new Vector3(
          ground.x + hash(column + index * TREE.east, row) - TREE.half,
          ground.y,
          ground.z + hash(column, row + index * TREE.south) - TREE.half,
        );
        const size = hash(column + index, row * TREE.size.rows + TREE.size.lift);
        return memberAt(at, growth.base + size * growth.spread);
      }),
    );

const townTrees = treesAt(TREE.town);
const groveTrees = treesAt(TREE.grove);

const groveAt = (cell: Cell): readonly Member[] => {
  const spot = spotOf(cell);
  return groveTrees(cell, new Vector3(spot.x, heightOf(GROUND), spot.z));
};

const hasLamp = ({ cell, kind, reach }: Tile): boolean =>
  kind === "asphalt" &&
  reach > CITY.plaza &&
  hash(
    cell.column * LAMP.odds.columns + LAMP.odds.shift,
    cell.row * LAMP.odds.rows + LAMP.odds.lift,
  ) > LAMP.odds.floor;

const lampAt = ({ cell, top }: Tile): Member => {
  const side = Math.floor(
    hash(cell.column, cell.row * LAMP.side.rows + LAMP.side.lift) * LAMP.side.steps,
  );
  const angle = (side * Math.PI * LAMP.side.half) / LAMP.side.steps;
  const at = new Vector3(
    top.x + Math.cos(angle) * LAMP.reach,
    top.y,
    top.z + Math.sin(angle) * LAMP.reach,
  );
  return memberAt(at, LAMP.size);
};

const forest = (terrain: Terrain, free: readonly Tile[], paints: Paints): InstancedMesh => {
  const members = [
    ...pipe(
      free,
      Arr.filter((tile) => tile.kind === "grass"),
      Arr.flatMap((tile) => townTrees(tile.cell, tile.top)),
    ),
    ...pipe(terrain.groves, Arr.flatMap(groveAt)),
  ];
  const trees = crowdOf({ geometry: geometryOf(props.tree), material: paints.toon, members });
  trees.castShadow = true;
  return trees;
};

export const createGreenery = (terrain: Terrain, paints: Paints): Group => {
  const free = pipe(
    [...terrain.tiles.values()],
    Arr.filter((tile) => !tile.fixed),
  );
  const lamps = pipe(free, Arr.filter(hasLamp), Arr.map(lampAt));
  const group = new Group();
  group.add(
    forest(terrain, free, paints),
    crowdOf({ geometry: geometryOf(props.lamp), material: paints.window, members: lamps }),
  );
  return group;
};

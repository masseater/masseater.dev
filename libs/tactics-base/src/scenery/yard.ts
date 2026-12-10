import { Array as Arr, Option, pipe } from "effect";
import { Group, Vector3 } from "three";
import type { Object3D } from "three";

import { cellAt, cellKey } from "#/hex.ts";
import type { Axial, Cell } from "#/hex.ts";
import { solidOf } from "#/mesh.ts";
import type { MeshData } from "#/mesh.ts";
import type { Paints } from "#/paints.ts";
import props from "#/scenery/props.json";
import yard from "#/scenery/yard.json";
import type { Terrain, Tile } from "#/terrain/index.ts";

/** @hime5 tactics-base.yard.pole */
type Pole = Readonly<{ column: number; row: number; shiftX: number; shiftZ: number }>;

/** @hime5 tactics-base.yard.stack */
type Stack = Readonly<{ column: number; row: number; mesh: MeshData }>;

/** @hime5 tactics-base.yard.fence */
const FENCE = { radius: 10, every: 3 } as const;

/** @hime5 tactics-base.yard.first */
const FIRST = 0;

/** @hime5 tactics-base.yard.last */
const LAST = 1;

/** @hime5 tactics-base.yard.sides */
const SIDES: readonly Axial[] = [
  { slant: 1, rise: 0 },
  { slant: 1, rise: -1 },
  { slant: 0, rise: -1 },
  { slant: -1, rise: 0 },
  { slant: -1, rise: 1 },
  { slant: 0, rise: 1 },
];

const tileAt = (terrain: Terrain, cell: Cell): Option.Option<Tile> =>
  Option.fromNullishOr(terrain.tiles.get(cellKey(cell)));

const standing = (at: Vector3, ...parts: readonly Object3D[]): Group => {
  const group = new Group();
  group.position.copy(at);
  group.add(...parts);
  return group;
};

const poleOf =
  (terrain: Terrain, paints: Paints) =>
  (pole: Pole): Option.Option<Group> =>
    Option.map(tileAt(terrain, pole), ({ top }) => {
      const glow = solidOf(props.poleGlow, paints.glow);
      glow.castShadow = false;
      const group = standing(top, solidOf(props.pole, paints.toon), glow);
      group.position.add(new Vector3(pole.shiftX, FIRST, pole.shiftZ));
      group.rotation.y = Math.atan2(pole.shiftZ, -pole.shiftX);
      return group;
    });

const stackOf =
  (terrain: Terrain, paints: Paints) =>
  (stack: Stack): Option.Option<Group> =>
    Option.map(tileAt(terrain, stack), ({ top }) =>
      standing(top, solidOf(stack.mesh, paints.toon)),
    );

const stride = (from: Axial, side: Axial, steps: number): Axial => ({
  slant: from.slant + side.slant * steps,
  rise: from.rise + side.rise * steps,
});

const ringWalk = (radius: number): readonly Axial[] => {
  const walk: Axial[] = [];
  let corner: Axial = { slant: -radius, rise: radius };
  for (const side of SIDES) {
    const from = corner;
    const edge = pipe(
      Arr.range(FIRST, radius - LAST),
      Arr.map((steps) => stride(from, side, steps)),
    );
    walk.push(...edge);
    corner = stride(from, side, radius);
  }
  return walk;
};

const pylonOf =
  (paints: Paints) =>
  ({ top }: Tile): Group => {
    const lamp = solidOf(props.pylonLamp, paints.glow);
    lamp.castShadow = false;
    return standing(top, solidOf(props.pylon, paints.toon), lamp);
  };

const fenceOf = (terrain: Terrain, paints: Paints): readonly Group[] =>
  pipe(
    ringWalk(FENCE.radius),
    Arr.filter((_at, index) => index % FENCE.every === FIRST),
    Arr.map((at) => tileAt(terrain, cellAt(at))),
    Arr.getSomes,
    Arr.filter((tile) => !tile.fixed),
    Arr.map(pylonOf(paints)),
  );

/** @hime5 tactics-base.yard.yard */
export type Yard = Readonly<{ group: Group; props: readonly Object3D[] }>;

export const createYard = (terrain: Terrain, paints: Paints): Yard => {
  const poles = pipe(yard.poles, Arr.map(poleOf(terrain, paints)), Arr.getSomes);
  const stacks = pipe(yard.stacks, Arr.map(stackOf(terrain, paints)), Arr.getSomes);
  const fence = fenceOf(terrain, paints);
  const group = new Group();
  group.add(...poles, ...stacks, ...fence);
  return { group, props: [...poles, ...stacks, ...fence] };
};

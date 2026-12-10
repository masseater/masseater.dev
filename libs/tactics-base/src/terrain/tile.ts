import type { Vector3 } from "three";

import type { Cell } from "#/hex.ts";

import type textures from "./tile-textures.json";

export type TileKind = keyof typeof textures;

/** @hime5 tactics-base.tile.district */
export type District =
  | "open"
  | "lowrise"
  | "midrise"
  | "tower"
  | "farTower"
  | "yard"
  | "gantry"
  | "outskirts";

/** @hime5 tactics-base.tile.tile */
export type Tile = Readonly<{
  cell: Cell;
  kind: TileKind;
  level: number;
  top: Vector3;
  fixed: boolean;
  reach: number;
}>;

/** @hime5 tactics-base.tile.site */
export type Site = Readonly<{
  at: Vector3;
  district: Exclude<District, "open">;
  spread: number;
  roll: number;
  spin: number;
}>;

/** @hime5 tactics-base.tile.terrain */
export type Terrain = Readonly<{
  tiles: ReadonlyMap<string, Tile>;
  sites: readonly Site[];
  groves: readonly Cell[];
}>;

/** @hime5 tactics-base.tile.level */
const LEVEL = { base: 0.45, step: 0.34 } as const;

/** @hime5 tactics-base.tile.hex-height */
export const HEX_HEIGHT = 3;

/** @hime5 tactics-base.tile.ground */
export const GROUND = 1;

/** @hime5 tactics-base.tile.sea */
export const SEA = 0;

export const heightOf = (level: number): number => LEVEL.base + level * LEVEL.step;

import type { Vector3 } from "three";

import type { Cell } from "#/shared/lib/hex.ts";

import type textures from "./tile-textures.json";

export type TileKind = keyof typeof textures;

export type District =
  | "open"
  | "lowrise"
  | "midrise"
  | "tower"
  | "farTower"
  | "yard"
  | "gantry"
  | "outskirts";

export type Tile = Readonly<{
  cell: Cell;
  kind: TileKind;
  level: number;
  top: Vector3;
  fixed: boolean;
  reach: number;
}>;

export type Site = Readonly<{
  at: Vector3;
  district: Exclude<District, "open">;
  spread: number;
  roll: number;
  spin: number;
}>;

export type Terrain = Readonly<{
  tiles: ReadonlyMap<string, Tile>;
  sites: readonly Site[];
  groves: readonly Cell[];
}>;

const LEVEL = { base: 0.45, step: 0.34 } as const;

export const HEX_HEIGHT = 3;

export const GROUND = 1;

export const SEA = 0;

export const heightOf = (level: number): number => LEVEL.base + level * LEVEL.step;

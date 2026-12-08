import type { Terrain } from "./tile.ts";

/** @hime5 tactics-base.relief.near */
const NEAR = 1.3;

/** @hime5 tactics-base.relief.sea-floor */
const SEA_FLOOR = 0;

/** @hime5 tactics-base.relief.square */
const SQUARE = 2;

export const groundAt =
  (terrain: Terrain) =>
  (x: number, depth: number): number => {
    let highest = SEA_FLOOR;
    for (const { top } of terrain.tiles.values()) {
      if ((top.x - x) ** SQUARE + (top.z - depth) ** SQUARE < NEAR) {
        highest = Math.max(highest, top.y);
      }
    }
    return highest;
  };

import type { Terrain } from "./tile.ts";

const NEAR = 1.3;
const SEA_FLOOR = 0;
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

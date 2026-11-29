import { Array as Arr } from "effect";
import { CylinderGeometry } from "three";
import type { BufferGeometry } from "three";

import { HEX_HEIGHT } from "#/entities/terrain/model/tile.ts";

export const HEX = { radius: 1, sides: 6, layers: 1, wall: 0.5, half: 2 } as const;

const FIRST = 0;

const wrapWalls = (hex: BufferGeometry): BufferGeometry => {
  const normal = hex.getAttribute("normal");
  const uv = hex.getAttribute("uv");
  for (const index of Arr.range(FIRST, uv.count - HEX.radius)) {
    if (Math.abs(normal.getY(index)) < HEX.wall) {
      uv.setX(index, uv.getX(index) * HEX.sides);
    }
  }
  uv.needsUpdate = true;
  return hex;
};

export const hexOf = (): BufferGeometry => {
  const solid = new CylinderGeometry(HEX.radius, HEX.radius, HEX_HEIGHT, HEX.sides, HEX.layers);
  solid.rotateY(Math.PI / HEX.sides);
  const hex = solid.toNonIndexed();
  hex.computeVertexNormals();
  return wrapWalls(hex);
};

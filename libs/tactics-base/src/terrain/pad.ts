import { Mesh, MeshToonMaterial } from "three";
import type { Texture } from "three";

import { HEX_HEIGHT } from "#/terrain/tile.ts";

import { HEX, hexOf } from "./hex.ts";
import { skinOf } from "./skin.ts";

/** @hime5 tactics-base.pad.pad */
const PAD = { squash: 0.1, side: "#3a3e48" } as const;

export const createPad = (gradient: Texture): Mesh => {
  const side = new MeshToonMaterial({ color: PAD.side, gradientMap: gradient });
  const [, top = side] = skinOf("pad", gradient).textured;
  const pad = new Mesh(hexOf(), [side, top, side]);
  pad.scale.set(HEX.radius, PAD.squash, HEX.radius);
  pad.position.y = (-HEX_HEIGHT * PAD.squash) / HEX.half;
  return pad;
};

import { Array as Arr, pipe, Struct } from "effect";
import { Color, Group, MathUtils, Matrix4, Mesh, MeshToonMaterial, RingGeometry } from "three";
import type { BufferGeometry, InstancedMesh, Texture } from "three";

import { crowdOf } from "#/crowd.ts";
import type { Member } from "#/crowd.ts";
import { roll } from "#/hash.ts";
import { CITY, SEA_START, SECTOR } from "#/terrain/survey.ts";
import textures from "#/terrain/tile-textures.json";
import { GROUND, heightOf, HEX_HEIGHT, SEA } from "#/terrain/tile.ts";
import type { Terrain, Tile, TileKind } from "#/terrain/tile.ts";

import { HEX, hexOf } from "./hex.ts";
import { skinOf, waterShade } from "./skin.ts";
import type { Skin } from "./skin.ts";

/** @hime5 tactics-base.ground.ground */
export type Ground = Readonly<{ group: Group; flatten: (flat: boolean) => void }>;

/** @hime5 tactics-base.ground.turn */
const TURN = { salt: { columns: 3, shift: 1, rows: 5, lift: 2 }, steps: 6 } as const;

/** @hime5 tactics-base.ground.tint */
const TINT = {
  salt: { columns: 7, shift: 3, rows: 13, lift: 1 },
  base: 0.93,
  spread: 0.12,
  plain: 1,
} as const;

/** @hime5 tactics-base.ground.rim */
const RIM = {
  outer: 900,
  land: 64,
  sea: 32,
  rings: 1,
  sink: 0.02,
  dip: 0.11,
  woods: "#3f5f38",
  town: "#3e4149",
} as const;

/** @hime5 tactics-base.ground.still */
const STILL = 0;

const isTurned = (kind: TileKind): boolean => kind !== "concrete" && kind !== "pad";

const turnOf = ({ cell, kind }: Tile): number => {
  if (isTurned(kind)) {
    return (Math.floor(roll(cell, TURN.salt) * TURN.steps) * Math.PI * HEX.half) / TURN.steps;
  }
  return STILL;
};

const tintOf = ({ cell, kind }: Tile): number => {
  if (isTurned(kind)) {
    return TINT.base + roll(cell, TINT.salt) * TINT.spread;
  }
  return TINT.plain;
};

const memberOf = (tile: Tile): Member => {
  const matrix = new Matrix4().makeRotationY(turnOf(tile));
  matrix.setPosition(tile.top.x, tile.top.y - HEX_HEIGHT / HEX.half, tile.top.z);
  return { matrix, tint: new Color().setScalar(tintOf(tile)) };
};

/** @hime5 tactics-base.ground.patch */
type Patch = Readonly<{ mesh: InstancedMesh; skin: Skin }>;

const patchOf =
  (hex: BufferGeometry, tiles: readonly Tile[], gradient: Texture) =>
  (kind: TileKind): Patch => {
    const skin = skinOf(kind, gradient);
    const members = pipe(
      tiles,
      Arr.filter((tile) => tile.kind === kind),
      Arr.map(memberOf),
    );
    const mesh = crowdOf({ geometry: hex, material: new MeshToonMaterial(), members });
    mesh.material = [...skin.textured];
    mesh.castShadow = kind !== "water";
    mesh.receiveShadow = true;
    return { mesh, skin };
  };

/** @hime5 tactics-base.terrain.ground.rim */
type Rim = Readonly<{ from: number; sweep: number; shade: string; height: number; parts: number }>;

const rimOf =
  (gradientMap: Texture) =>
  ({ from, sweep, shade, height, parts }: Rim): Mesh => {
    const start = MathUtils.degToRad(from - SECTOR.quarter);
    const ring = new RingGeometry(
      CITY.shore,
      RIM.outer,
      parts,
      RIM.rings,
      start,
      MathUtils.degToRad(sweep),
    );
    const rim = new Mesh(ring, new MeshToonMaterial({ color: shade, gradientMap }));
    rim.rotation.x = -Math.PI / HEX.half;
    rim.position.y = height;
    return rim;
  };

/** @hime5 tactics-base.ground.rims */
const RIMS: readonly Rim[] = [
  {
    from: SECTOR.seaEnd,
    sweep: SECTOR.woodEnd - SECTOR.seaEnd,
    shade: RIM.woods,
    height: heightOf(GROUND) - RIM.sink,
    parts: RIM.land,
  },
  {
    from: SECTOR.woodEnd,
    sweep: SECTOR.turn - (SECTOR.woodEnd - SEA_START),
    shade: RIM.town,
    height: heightOf(GROUND) - RIM.sink,
    parts: RIM.land,
  },
  {
    from: SEA_START,
    sweep: SECTOR.seaEnd - SEA_START,
    shade: waterShade,
    height: heightOf(SEA) - RIM.dip,
    parts: RIM.sea,
  },
];

const coatOf = (skin: Skin, flat: boolean): readonly MeshToonMaterial[] => {
  if (flat) {
    return skin.flat;
  }
  return skin.textured;
};

const meshOf = (patch: Patch): InstancedMesh => patch.mesh;

export const createGround = (terrain: Terrain, gradient: Texture): Ground => {
  const patch = patchOf(hexOf(), [...terrain.tiles.values()], gradient);
  const patches = pipe(Struct.keys(textures), Arr.map(patch));
  const group = new Group();
  const rims = pipe(RIMS, Arr.map(rimOf(gradient)));
  group.add(...pipe(patches, Arr.map(meshOf)), ...rims);
  return {
    group,
    flatten: (flat): void => {
      for (const { mesh, skin } of patches) {
        mesh.material = [...coatOf(skin, flat)];
      }
    },
  };
};

import { Array as Arr, Option, pipe, String as Str } from "effect";
import {
  Color,
  DataTexture,
  MeshToonMaterial,
  NearestFilter,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import type { Texture } from "three";

import textures from "#/terrain/tile-textures.json";
import type { TileKind } from "#/terrain/tile.ts";

/** @hime5 tactics-base.skin.sheet */
type Sheet = Readonly<{ flat: string; palette: readonly string[]; rows: readonly string[] }>;

/** @hime5 tactics-base.skin.skin */
export type Skin = Readonly<{
  textured: readonly MeshToonMaterial[];
  flat: readonly MeshToonMaterial[];
}>;

/** @hime5 tactics-base.skin.byte */
const BYTE = 255;

/** @hime5 tactics-base.skin.radix */
const RADIX = 36;

/** @hime5 tactics-base.skin.blank */
const BLANK: readonly number[] = [];

const inkOf = (shade: string): readonly number[] => {
  const color = new Color(shade);
  return [Math.round(color.r * BYTE), Math.round(color.g * BYTE), Math.round(color.b * BYTE), BYTE];
};

const rowBytes =
  (inks: readonly (readonly number[])[]) =>
  (row: string): readonly number[] =>
    pipe(
      Str.split(row, ""),
      Arr.flatMap((mark) =>
        Option.getOrElse(Arr.get(inks, Number.parseInt(mark, RADIX)), () => BLANK),
      ),
    );

const tiled = (texture: DataTexture): DataTexture => {
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
};

const textureOf = ({ palette, rows }: Sheet): DataTexture => {
  const inks = pipe(palette, Arr.map(inkOf));
  const bytes = pipe(Arr.reverse(rows), Arr.flatMap(rowBytes(inks)));
  const width = pipe(
    Arr.head(rows),
    Option.match({ onNone: () => rows.length, onSome: Str.length }),
  );
  return tiled(new DataTexture(Uint8Array.from(bytes), width, rows.length, RGBAFormat));
};

const coated = (sheet: Sheet, gradientMap: Texture): MeshToonMaterial =>
  new MeshToonMaterial({ color: "#ffffff", gradientMap, map: textureOf(sheet) });

const plain = (sheet: Sheet, gradientMap: Texture): MeshToonMaterial =>
  new MeshToonMaterial({ color: sheet.flat, gradientMap });

/** @hime5 tactics-base.skin.water-shade */
export const waterShade = textures.water.top.flat;

export const skinOf = (kind: TileKind, gradient: Texture): Skin => {
  const { side, top } = textures[kind];
  const wall = coated(side, gradient);
  const bare = plain(side, gradient);
  return {
    textured: [wall, coated(top, gradient), wall],
    flat: [bare, plain(top, gradient), bare],
  };
};

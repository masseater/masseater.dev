import type { Candidates, PublishedMosaic, Tiles } from "@thumb-mosaic/mosaic";
import { slugPath, versionPath } from "@thumb-mosaic/mosaic";
import { Array, Option, pipe } from "effect";

export type Mosaic = typeof PublishedMosaic.Type;
export type TileList = typeof Tiles.Type;
export type CandidateList = typeof Candidates.Type;

/** @hime5 mosaic.paths.variant-file */
export interface VariantFile {
  readonly slug: string;
  readonly mosaic: Mosaic;
  readonly variant: number;
}

/** @hime5 mosaic.paths.missing */
const MISSING = "";

export const candidatesPath = ({ slug, mosaic }: Omit<VariantFile, "variant">): string =>
  `${slugPath(slug)}/${mosaic.candidates}`;

const variantPath = ({ slug, mosaic, variant }: VariantFile): string =>
  pipe(
    Array.get(mosaic.variants, variant),
    Option.match({
      onNone: () => MISSING,
      onSome: ({ version }) => versionPath({ slug, variant, version }),
    }),
  );

export const tilesPath = (file: VariantFile): string => `${variantPath(file)}/${file.mosaic.tiles}`;

export const tileChunkPath = (file: VariantFile & { readonly index: number }): string =>
  `${variantPath(file)}/${file.mosaic.chunk.dir}/${Math.floor(file.index / file.mosaic.chunk.size)}.json`;

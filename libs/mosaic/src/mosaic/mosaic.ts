import { Schema } from "effect";

/** @hime5 mosaic.mosaic.level */
const Level = Schema.Struct({
  tw: Schema.Int,
  th: Schema.Int,
  block: Schema.Int,
  blocks: Schema.Array(Schema.Tuple([Schema.Int, Schema.Int, Schema.String])),
});

/** @hime5 mosaic.mosaic.tile */
export const Tile = Schema.Tuple([
  Schema.Int,
  Schema.String,
  Schema.String,
  Schema.String,
  Schema.String,
]);

/** @hime5 mosaic.mosaic.tiles */
export const Tiles = Schema.Array(Tile);

/** @hime5 mosaic.mosaic.published-mosaic */
export const PublishedMosaic = Schema.Struct({
  character: Schema.String,
  credit: Schema.String,
  cols: Schema.Int,
  rows: Schema.Int,
  variants: Schema.Array(Schema.Struct({ version: Schema.String, meanDelta: Schema.Finite })),
  levels: Schema.Array(Level),
  tile: Schema.Struct({ width: Schema.Int, height: Schema.Int }),
  cells: Schema.Array(Schema.Int),
  og: Schema.String,
  tiles: Schema.String,
  candidates: Schema.String,
  chunk: Schema.Struct({ size: Schema.Int, dir: Schema.String }),
});

/** @hime5 mosaic.mosaic.candidates */
export const Candidates = Schema.Tuple([Schema.Int, Schema.Int]).pipe(Schema.Array, Schema.Array);

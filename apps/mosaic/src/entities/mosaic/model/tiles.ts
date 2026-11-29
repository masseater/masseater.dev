import { assignedTiles } from "@thumb-mosaic/mosaic";
import { Array, Effect, Option, pipe } from "effect";
import type { HttpClient } from "effect/http";

import type { FileUnavailable } from "#/entities/mosaic/api/file-unavailable.ts";
import { tilesFile } from "#/entities/mosaic/api/load-tiles.ts";
import { tileChunkPath, tilesPath } from "#/entities/mosaic/api/paths.ts";
import type { TileList } from "#/entities/mosaic/api/paths.ts";
import { variantOf } from "#/entities/mosaic/lib/files.ts";
import type { Visit } from "#/entities/mosaic/lib/files.ts";

export type TilePath = Readonly<{ path: string }>;

const FIRST = 0;
const NEXT = 1;

export const variantTilePaths = (visit: Visit): readonly TilePath[] =>
  pipe(
    Array.range(FIRST, visit.mosaic.variants.length - NEXT),
    Array.map((variant) => ({ path: tilesPath({ ...visit, variant }) })),
  );

export const visitTiles = ({
  visit,
  lists,
}: Readonly<{ visit: Visit; lists: readonly TileList[] }>): TileList =>
  assignedTiles({ choice: visit.choice, lists });

export const tileChunkPaths = ({
  visit,
  selection,
}: Readonly<{ visit: Visit; selection: Option.Option<number> }>): readonly TilePath[] =>
  pipe(
    selection,
    Option.map((index) => ({
      path: tileChunkPath({ ...visit, variant: variantOf({ visit, index }), index }),
    })),
    Option.toArray,
  );

export const tileInChunk = ({
  visit,
  chunk,
  index,
}: Readonly<{ visit: Visit; chunk: TileList; index: number }>): Option.Option<TileList[number]> =>
  Array.get(chunk, index % visit.mosaic.chunk.size);

/** @stability experimental */
export const loadAssignedTiles = (
  visit: Visit,
): Effect.Effect<TileList, FileUnavailable, HttpClient.HttpClient> =>
  Effect.map(
    Effect.forEach(variantTilePaths(visit), ({ path }) => tilesFile(path), {
      concurrency: "unbounded",
    }),
    (lists) => visitTiles({ visit, lists }),
  );

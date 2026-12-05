import type { Component } from "@effect/ui";
import { Array, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import {
  tileInChunk,
  variantTilePaths,
  tileChunkPaths,
  visitTiles,
} from "#/entities/mosaic/index.ts";
import type { LoadTiles, LoadVisit, TileList, Visit } from "#/entities/mosaic/index.ts";
import { hasQuery } from "#/features/search-tiles/index.ts";

import type { OverlayState } from "./mosaic-overlay.ts";

type Visits = Component.KeyedResults<typeof LoadVisit>;
type TileResults = Component.KeyedResults<typeof LoadTiles>;

const NO_TILES: TileList = [];

/** @stability experimental */
export const visitResult = (visits: Visits): AsyncResult.AsyncResult<Visit, unknown> =>
  pipe(
    Array.head(visits),
    Option.match({
      onNone: (): AsyncResult.AsyncResult<Visit, unknown> => AsyncResult.initial(),
      onSome: ({ result }) => result,
    }),
  );

const loadedVisit = (visits: Visits): Option.Option<Visit> =>
  AsyncResult.value(visitResult(visits));

/** @stability experimental */
export const tileListPaths = ({
  visits,
  search,
}: Readonly<{ visits: Visits; search: string }>): ReturnType<typeof variantTilePaths> =>
  pipe(
    loadedVisit(visits),
    Option.filter(() => hasQuery(search)),
    Option.match({ onNone: () => [], onSome: variantTilePaths }),
  );

/** @stability experimental */
export const chunkPaths = ({
  visits,
  selection,
}: Readonly<{ visits: Visits; selection: Option.Option<number> }>): ReturnType<
  typeof tileChunkPaths
> =>
  pipe(
    loadedVisit(visits),
    Option.match({ onNone: () => [], onSome: (visit) => tileChunkPaths({ visit, selection }) }),
  );

const listOf = ({ result }: TileResults[number]): TileList =>
  result.pipe(
    AsyncResult.value,
    Option.getOrElse(() => NO_TILES),
  );

/** @stability experimental */
export const overlayState = ({
  visit,
  arrived,
  search,
  tiles,
  chunk,
  selection,
}: Readonly<{
  visit: Visit;
  arrived: boolean;
  search: string;
  tiles: TileResults;
  chunk: TileResults;
  selection: Option.Option<number>;
}>): OverlayState => ({
  visit,
  arrived,
  search,
  tiles: visitTiles({ visit, lists: pipe(tiles, Array.map(listOf)) }),
  selected: Option.gen(function* selected() {
    const index = yield* selection;
    const entry = yield* Array.head(chunk);
    const tile = yield* tileInChunk({ visit, chunk: listOf(entry), index });
    return { index, tile };
  }),
});

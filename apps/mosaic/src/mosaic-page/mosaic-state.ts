import { settled, settledList } from "@masseater.dev/plover";
import { Array, Option, Predicate, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { Component } from "effect/ui";

import { tileInChunk, variantTilePaths, tileChunkPaths, visitTiles } from "#/mosaic/index.ts";
import type { LoadTiles, LoadVisit, TileList, Visit } from "#/mosaic/index.ts";
import { hasQuery } from "#/search-tiles/index.ts";

import type { OverlayState } from "./mosaic-overlay.ts";

/** @stability experimental */
export type Visits = Component.KeyedResults<typeof LoadVisit>;
/** @stability experimental */
export type TileResults = Component.KeyedResults<typeof LoadTiles>;

/** @stability experimental */
export const visitResult = (
  visits: Visits,
): Option.Option<AsyncResult.AsyncResult<Visit, unknown>> =>
  pipe(
    Array.head(visits),
    Option.map(({ result }) => result),
  );

/** @hime5 mosaic.mosaic-state.started */
const started = Predicate.not(Predicate.isTagged("Initial"));

/** @stability experimental */
export const startedVisit = (
  visits: Visits,
): Option.Option<AsyncResult.AsyncResult<Visit, unknown>> =>
  visitResult(visits).pipe(Option.filter(started));

const loadedVisit = (visits: Visits): Option.Option<Visit> =>
  Option.flatMap(visitResult(visits), settled);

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

const listOf = ({ result }: TileResults[number]): TileList => settledList(result);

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

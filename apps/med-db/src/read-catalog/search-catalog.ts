import { Access, Query } from "@masseater.dev/plover";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Component } from "effect/ui";

import {
  filterPeople,
  filterSongs,
  filterVideos,
  SearchResultsJson,
} from "#/catalog-views/index.ts";
import type { SearchResults } from "#/catalog-views/index.ts";
import { SEARCHED } from "#/read-catalog/freshness.ts";

/** @hime5 med-db.search-catalog.search-limit */
const SEARCH_LIMIT = 20;

/** @hime5 med-db.search-catalog.lists */
const lists = Effect.all(
  {
    videos: Effect.promise(() => import("virtual:med-db/videos")),
    songs: Effect.promise(() => import("virtual:med-db/songs")),
    people: Effect.promise(() => import("virtual:med-db/people")),
  },
  { concurrency: "unbounded" },
);

const searched = ({ keyword }: Readonly<{ keyword: string }>): Effect.Effect<SearchResults> =>
  lists.pipe(
    Effect.map(({ videos, songs, people }) => ({
      songs: pipe(
        filterSongs({ keyword })(songs.data),
        Arr.take(SEARCH_LIMIT),
        Arr.map(({ id, title }) => ({ id, title })),
      ),
      videos: Arr.take(filterVideos({ keyword })(videos.data), SEARCH_LIMIT),
      people: pipe(
        filterPeople({ keyword })(people.data),
        Arr.take(SEARCH_LIMIT),
        Arr.map(({ id, name }) => ({ id, name })),
      ),
    })),
  );

/** @stability experimental */
export class SearchCatalog extends Query.Service<SearchCatalog>()({
  access: Access.public,
  args: { keyword: Schema.String },
  success: SearchResultsJson,
  staleTime: SEARCHED,
}) {}

/**
 * @hime5 med-db.search-catalog.search-catalog-layer
 * @stability experimental
 */
export const searchCatalogLayer = SearchCatalog.toLayer(Effect.succeed(searched));

/** @stability experimental */
export const withSearch = Component.provide(searchCatalogLayer);

import { Array as Arr, Effect, Schema, pipe } from "effect";
import { Component, Query } from "effect/ui";

import {
  filterPeople,
  filterSongs,
  filterVideos,
  SearchResultsJson,
} from "#/shared/catalog-views/index.ts";
import type { SearchResults } from "#/shared/catalog-views/index.ts";
import { SEARCHED } from "#/shared/read-catalog/model/freshness.ts";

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
export class SearchCatalog extends Query.Service<SearchCatalog>()("med-db/SearchCatalog", {
  args: { keyword: Schema.String },
  success: SearchResultsJson,
  staleTime: SEARCHED,
}) {
  public static readonly layer = this.toLayer(Effect.succeed(searched));
}

/** @stability experimental */
export const withSearch = Component.provide(SearchCatalog.layer);

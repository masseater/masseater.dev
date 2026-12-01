import { Array as Arr, Effect } from "effect";

import type { SearchResults } from "#/entities/catalog/index.ts";
import { listPeople } from "#/entities/person/index.server.ts";
import { listSongs } from "#/entities/song/index.server.ts";
import { listVideos } from "#/entities/video/index.server.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { keywordOf } from "#/shared/db/index.server.ts";
import type { CatalogDb } from "#/shared/db/index.server.ts";

import { SearchCatalog } from "./search-catalog.ts";

const SEARCH_LIMIT = 20;

const searched = ({
  keyword,
}: Readonly<{ keyword: string }>): Effect.Effect<SearchResults, never, CatalogDb> =>
  Effect.all(
    {
      songs: listSongs(keywordOf(keyword)),
      videos: listVideos({ keyword }),
      people: listPeople(keywordOf(keyword)),
    },
    { concurrency: "unbounded" },
  ).pipe(
    Effect.map(({ songs, videos, people }) => ({
      songs: Arr.take(songs, SEARCH_LIMIT),
      videos: Arr.take(videos, SEARCH_LIMIT),
      people: Arr.take(people, SEARCH_LIMIT),
    })),
  );

/** @stability experimental */
export const SearchCatalogLive = SearchCatalog.toLayer(served(searched));

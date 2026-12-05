import { Effect } from "effect";

import { fromCatalog } from "#/shared/catalog/index.server.ts";

export const getStats = fromCatalog((catalog) => ({
  songs: catalog.songs.length,
  videos: catalog.videos.length,
  parts: catalog.parts.length,
  people: catalog.people.length,
})).pipe(Effect.withSpan("catalog.stats"));

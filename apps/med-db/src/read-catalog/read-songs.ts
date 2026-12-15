import { Access, Query } from "@masseater.dev/plover";

import { SongSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @hime5 med-db.read-songs.most-songs */
const MOST_SONGS = 100_000;

/** @stability experimental */
export class ReadSongs extends Query.Service<ReadSongs>()({
  access: Access.public,
  success: SongSummariesJson,
  maxItems: MOST_SONGS,
  staleTime: PUBLISHED,
}) {}

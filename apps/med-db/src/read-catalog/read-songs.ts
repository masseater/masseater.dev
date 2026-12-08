import { Query } from "@masseater.dev/plover";

import { SongSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadSongs extends Query.Service<ReadSongs>()({
  success: SongSummariesJson,
  staleTime: PUBLISHED,
}) {}

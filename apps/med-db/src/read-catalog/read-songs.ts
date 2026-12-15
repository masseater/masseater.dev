import { Access, Query } from "@masseater.dev/plover";

import { SongSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadSongs extends Query.Service<ReadSongs>()({
  access: Access.public,
  success: SongSummariesJson,
  staleTime: PUBLISHED,
}) {}

import { Query } from "@masseater.dev/plover";

import { SongSummariesJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadSongs extends Query.Service<ReadSongs>()({
  success: SongSummariesJson,
  staleTime: PUBLISHED,
}) {}

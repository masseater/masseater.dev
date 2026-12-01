import { Query } from "@masseater.dev/plover";

import { SongSummariesJson } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadSongs extends Query.Service<ReadSongs>()({
  success: SongSummariesJson,
  staleTime: PUBLISHED,
}) {}

import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { SongDetailJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED, ById } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadSong extends Query.Service<ReadSong>()({
  args: ById,
  success: Schema.NullOr(SongDetailJson),
  staleTime: PUBLISHED,
}) {}

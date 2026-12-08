import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { SongDetailJson } from "#/catalog-views/index.ts";
import { PUBLISHED, ById } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadSong extends Query.Service<ReadSong>()({
  args: ById,
  success: Schema.NullOr(SongDetailJson),
  staleTime: PUBLISHED,
}) {}

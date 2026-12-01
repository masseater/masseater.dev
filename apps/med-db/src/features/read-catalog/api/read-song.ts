import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { SongDetailJson } from "#/entities/catalog/index.ts";
import { PUBLISHED, ById } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadSong extends Query.Service<ReadSong>()({
  args: ById,
  success: Schema.NullOr(SongDetailJson),
  staleTime: PUBLISHED,
}) {}

import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { VideoDetailJson } from "#/entities/catalog/index.ts";
import { PUBLISHED, ById } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadVideo extends Query.Service<ReadVideo>()({
  args: ById,
  success: Schema.NullOr(VideoDetailJson),
  staleTime: PUBLISHED,
}) {}

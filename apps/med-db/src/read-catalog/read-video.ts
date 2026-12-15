import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { VideoDetailJson } from "#/catalog-views/index.ts";
import { PUBLISHED, ById } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadVideo extends Query.Service<ReadVideo>()({
  access: Access.public,
  args: ById,
  success: Schema.NullOr(VideoDetailJson),
  staleTime: PUBLISHED,
}) {}

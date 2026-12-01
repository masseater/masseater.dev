import { Query } from "@masseater.dev/plover";

import { VideoSummariesJson } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadVideos extends Query.Service<ReadVideos>()({
  success: VideoSummariesJson,
  staleTime: PUBLISHED,
}) {}

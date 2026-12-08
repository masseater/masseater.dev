import { Query } from "@masseater.dev/plover";

import { VideoSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadVideos extends Query.Service<ReadVideos>()({
  success: VideoSummariesJson,
  staleTime: PUBLISHED,
}) {}

import { Query } from "@masseater.dev/plover";

import { VideoSummariesJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadVideos extends Query.Service<ReadVideos>()({
  success: VideoSummariesJson,
  staleTime: PUBLISHED,
}) {}

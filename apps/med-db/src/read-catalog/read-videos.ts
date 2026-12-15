import { Access, Query } from "@masseater.dev/plover";

import { VideoSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @hime5 med-db.read-videos.most-videos */
const MOST_VIDEOS = 50_000;

/** @stability experimental */
export class ReadVideos extends Query.Service<ReadVideos>()({
  access: Access.public,
  success: VideoSummariesJson,
  maxItems: MOST_VIDEOS,
  staleTime: PUBLISHED,
}) {}

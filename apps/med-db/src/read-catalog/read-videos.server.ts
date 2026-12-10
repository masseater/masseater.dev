import { videoSummaries } from "#/catalog-views/index.ts";
import { fromCatalog } from "#/catalog/index.server.ts";
import { served } from "#/read-catalog/served.server.ts";

import { ReadVideos } from "./read-videos.ts";

/**
 * @hime5 med-db.read-videos.server.read-videos-live
 * @stability experimental
 */
export const ReadVideosLive = ReadVideos.toLayer(served(() => fromCatalog(videoSummaries)));

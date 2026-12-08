import { videoSummaries } from "#/shared/catalog-views/index.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadVideos } from "./read-videos.ts";

/** @hime5 med-db.read-videos.server.read-videos-live @stability experimental */
export const ReadVideosLive = ReadVideos.toLayer(served(() => fromCatalog(videoSummaries)));

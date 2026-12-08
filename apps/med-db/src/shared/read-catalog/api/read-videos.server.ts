import { videoSummaries } from "#/shared/catalog-views/index.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadVideos } from "./read-videos.ts";

/** @stability experimental */
export const ReadVideosLive = ReadVideos.toLayer(served(() => fromCatalog(videoSummaries)));

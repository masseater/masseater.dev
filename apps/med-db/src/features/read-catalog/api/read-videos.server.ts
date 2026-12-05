import { videoSummaries } from "#/entities/catalog/index.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";

import { ReadVideos } from "./read-videos.ts";

/** @stability experimental */
export const ReadVideosLive = ReadVideos.toLayer(served(() => fromCatalog(videoSummaries)));

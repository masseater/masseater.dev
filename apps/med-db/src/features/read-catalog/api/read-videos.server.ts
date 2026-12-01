import { listVideos } from "#/entities/video/index.server.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";

import { ReadVideos } from "./read-videos.ts";

/** @stability experimental */
export const ReadVideosLive = ReadVideos.toLayer(served(() => listVideos({})));

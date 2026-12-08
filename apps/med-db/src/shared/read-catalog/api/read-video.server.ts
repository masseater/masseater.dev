import { Effect, Option } from "effect";

import { served } from "#/shared/read-catalog/lib/served.server.ts";
import type { ById } from "#/shared/read-catalog/lib/served.server.ts";
import { getVideo } from "#/shared/video/index.server.ts";

import { ReadVideo } from "./read-video.ts";

/** @hime5 med-db.read-video.server.read-video-live @stability experimental */
export const ReadVideoLive = ReadVideo.toLayer(
  served(({ id }: ById) => getVideo(id).pipe(Effect.map(Option.getOrNull))),
);

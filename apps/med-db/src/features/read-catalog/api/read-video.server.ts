import { Effect, Option } from "effect";

import { getVideo } from "#/entities/video/index.server.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import type { ById } from "#/features/read-catalog/lib/served.server.ts";

import { ReadVideo } from "./read-video.ts";

/** @stability experimental */
export const ReadVideoLive = ReadVideo.toLayer(
  served(({ id }: ById) => getVideo(id).pipe(Effect.map(Option.getOrNull))),
);

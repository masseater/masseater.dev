import { Effect } from "effect";
import type { Stream } from "effect";
import { Query } from "effect/ui";

import { Playback } from "#/preview-audio/playback.ts";
import type { AnyPlayback } from "#/preview-audio/playback.ts";

import { Player } from "./player.ts";

/** @stability experimental */
export class WatchPlayback extends Query.StreamService<WatchPlayback>()(
  "preview-audio/WatchPlayback",
  { success: Playback },
) {}

/**
 * @hime5 nembrook.watch-playback.watch-playback-layer
 * @stability experimental
 */
export const watchPlaybackLayer = WatchPlayback.toLayer(
  Effect.gen(function* build() {
    const player = yield* Player;
    return (): Stream.Stream<AnyPlayback> => player.changes;
  }),
);

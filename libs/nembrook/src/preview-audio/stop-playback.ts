import { Effect } from "effect";
import { Command } from "effect/ui";

import { Player } from "./player.ts";

/** @stability experimental */
export class StopPlayback extends Command.Service<StopPlayback>()("preview-audio/StopPlayback") {}

/**
 * @hime5 nembrook.stop-playback.stop-playback-layer
 * @stability experimental
 */
export const stopPlaybackLayer = StopPlayback.toLayer(
  Effect.gen(function* build() {
    const player = yield* Player;
    return (): Effect.Effect<void> => player.stop;
  }),
);

import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { Clip } from "#/preview-audio/playback.ts";

import { Player } from "./player.ts";

/** @stability experimental */
export class TogglePlayback extends Command.Service<TogglePlayback>()(
  "preview-audio/TogglePlayback",
  { args: { id: Schema.String, clips: Schema.Array(Clip) } },
) {}

/**
 * @hime5 nembrook.toggle-playback.toggle-playback-layer
 * @stability experimental
 */
export const togglePlaybackLayer = TogglePlayback.toLayer(
  Effect.gen(function* build() {
    const player = yield* Player;
    return (request): Effect.Effect<void> => player.toggle(request);
  }),
);

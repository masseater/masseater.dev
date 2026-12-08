import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { Clip } from "#/preview-audio/playback.ts";

import { Player } from "./player.ts";

/** @stability experimental */
export class TogglePlayback extends Command.Service<TogglePlayback>()(
  "preview-audio/TogglePlayback",
  { args: { id: Schema.String, clips: Schema.Array(Clip) } },
) {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const player = yield* Player;
      return (request): Effect.Effect<void> => player.toggle(request);
    }),
  );
}

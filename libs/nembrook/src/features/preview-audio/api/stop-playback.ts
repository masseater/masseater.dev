import { Command } from "@effect/ui";
import { Effect } from "effect";

import { Player } from "./player.ts";

/** @stability experimental */
export class StopPlayback extends Command.Service<StopPlayback>()("preview-audio/StopPlayback") {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const player = yield* Player;
      return (): Effect.Effect<void> => player.stop;
    }),
  );
}

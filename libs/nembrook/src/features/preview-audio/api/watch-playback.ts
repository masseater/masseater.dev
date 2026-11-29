import { Query } from "@effect/ui";
import { Effect } from "effect";
import type { Stream } from "effect";

import { Playback } from "#/features/preview-audio/model/playback.ts";
import type { AnyPlayback } from "#/features/preview-audio/model/playback.ts";

import { Player } from "./player.ts";

/** @stability experimental */
export class WatchPlayback extends Query.StreamService<WatchPlayback>()(
  "preview-audio/WatchPlayback",
  { success: Playback },
) {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const player = yield* Player;
      return (): Stream.Stream<AnyPlayback> => player.changes;
    }),
  );
}

import { Context, Layer } from "effect";
import type { Effect, Stream } from "effect";
import { FetchHttpClient } from "effect/http";

import type { AnyClip, AnyPlayback } from "#/features/preview-audio/model/playback.ts";

import { browserPlayer } from "./browser-player.ts";

export interface PlayRequest {
  readonly id: string;
  readonly clips: readonly AnyClip[];
}

export interface PlayerShape {
  readonly toggle: (request: PlayRequest) => Effect.Effect<void>;
  readonly stop: Effect.Effect<void>;
  readonly changes: Stream.Stream<AnyPlayback>;
}

/** @stability experimental */
export class Player extends Context.Service<Player, PlayerShape>()(
  "@masseater.dev/nembrook/features/preview-audio/api/player",
) {
  public static readonly live = Layer.effect(Player, browserPlayer).pipe(
    Layer.provide(FetchHttpClient.layer),
  );
}

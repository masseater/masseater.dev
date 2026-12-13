import { Context, Layer } from "effect";
import { FetchHttpClient } from "effect/http";

import { browserPlayer } from "./browser-player.ts";
import type { PlayerShape } from "./playback.ts";

/** @stability experimental */
export class Player extends Context.Service<Player, PlayerShape>()(
  "@masseater.dev/nembrook/preview-audio/player",
) {}

/**
 * @hime5 nembrook.player.player-live
 * @stability experimental
 */
export const playerLive = Layer.effect(Player, browserPlayer).pipe(
  Layer.provide(FetchHttpClient.layer),
);

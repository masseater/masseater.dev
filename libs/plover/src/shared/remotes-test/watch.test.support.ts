import { Command } from "@effect/ui";
import { Effect, Schema, Stream } from "effect";

import { FIVE, FOUR } from "./numbers.test.support.ts";

export const WATCHED = [FOUR, FIVE];

/** @stability experimental */
export class Watch extends Command.Service<Watch>()("plover/remotes-test/Watch", {
  success: Schema.Finite,
  stream: true,
}) {}

/** @stability experimental */
export const WatchLive = Watch.toLayer(Effect.succeed(() => Stream.fromIterable(WATCHED)));

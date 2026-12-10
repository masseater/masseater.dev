import { Effect, Random } from "effect";
import { Command } from "effect/ui";

import { MosaicMessage } from "./mosaic-message.ts";

/**
 * @hime5 mosaic.new-seed.new-seed
 * @stability experimental
 */
export const NewSeed = Command.make("NewSeed", {}, () =>
  Random.nextInt.pipe(Effect.map((seed) => MosaicMessage.GotSeed({ seed }))),
);

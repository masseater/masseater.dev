import { Command } from "@effect/ui";
import { Effect, Random } from "effect";

import { MosaicMessage } from "./mosaic-message.ts";

/** @stability experimental */
export const NewSeed = Command.make("NewSeed", {}, () =>
  Random.nextInt.pipe(Effect.map((seed) => MosaicMessage.GotSeed({ seed }))),
);

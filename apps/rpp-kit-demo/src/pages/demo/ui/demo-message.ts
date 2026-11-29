import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

import { PlayerEvent } from "#/features/play-song/index.ts";
import { Output, SourceTab } from "#/features/run-playground/index.ts";

/** @stability experimental */
export const DemoMessage = UiSchema.TaggedEnum({
  Toggled: {},
  Sought: { time: Schema.Finite },
  Played: { event: PlayerEvent },
  ChoseTab: { tab: SourceTab },
  MovedTab: { tab: SourceTab },
  Reported: { output: Output },
});

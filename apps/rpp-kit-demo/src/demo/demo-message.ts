import { Schema } from "effect";
import { UiSchema } from "effect/ui";

import { PlayerEvent } from "#/play-song/index.ts";
import { Output, SourceTab } from "#/run-playground/index.ts";

/**
 * @hime5 rpp-kit-demo.demo-message.demo-message
 * @stability experimental
 */
export const DemoMessage = UiSchema.TaggedEnum({
  Toggled: {},
  Sought: { time: Schema.Finite },
  Played: { event: PlayerEvent },
  ChoseTab: { tab: SourceTab },
  MovedTab: { tab: SourceTab },
  Reported: { output: Output },
});

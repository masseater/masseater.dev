import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const ProfileMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopyProfile: { text: Schema.String },
  CompletedWaitBeforeClear: { turn: Schema.Int },
});

export type ProfileMessageValue = typeof ProfileMessage.Type;

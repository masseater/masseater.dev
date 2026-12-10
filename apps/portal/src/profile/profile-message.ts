import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/**
 * @hime5 portal.profile.profile-message.profile-message
 * @stability experimental
 */
export const ProfileMessage = UiSchema.TaggedEnum({
  ClickedCopy: {},
  CompletedCopyProfile: { text: Schema.String },
  CompletedWaitBeforeClear: { turn: Schema.Int },
});

export type ProfileMessageValue = typeof ProfileMessage.Type;

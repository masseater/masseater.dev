import { confirmationSchema } from "@r_masseater/plover";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/**
 * @hime5 portal.memo.memo-message.memo-message
 * @stability experimental
 */
export const MemoMessage = UiSchema.TaggedEnum({
  SubmittedMemoForm: { description: Schema.String, content: Schema.String },
  SubmittedRetractForm: { reason: Schema.String },
  ConfirmedRetract: { confirmation: confirmationSchema() },
  CancelledRetract: {},
  ClickedRestore: { rev: Schema.Int },
  SucceededRetractMemo: { project: Schema.String },
});

export type MemoMessageValue = typeof MemoMessage.Type;

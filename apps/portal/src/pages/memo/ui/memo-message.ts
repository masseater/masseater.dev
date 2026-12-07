import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/** @stability experimental */
export const MemoMessage = UiSchema.TaggedEnum({
  SubmittedMemoForm: { description: Schema.String, content: Schema.String },
  SubmittedRetractForm: { reason: Schema.String },
  ClickedRestore: { rev: Schema.Int },
  SucceededChangeMemo: {},
  SucceededRetractMemo: { project: Schema.String },
  FailedChangeMemo: { text: Schema.String },
});

export type MemoMessageValue = typeof MemoMessage.Type;

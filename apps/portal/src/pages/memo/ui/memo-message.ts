import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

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

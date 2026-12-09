import { Schema } from "effect";
import { UiSchema } from "effect/ui";

/**
 * @hime5 med-db.list-message.list-message
 * @stability experimental
 */
export const ListMessage = UiSchema.TaggedEnum({
  ReachedEnd: {},
  TypedKeyword: { keyword: Schema.String },
  SubmittedKeyword: {},
});

/**
 * @hime5 med-db.list-message.list-model
 * @stability experimental
 */
export const ListModel = Schema.Struct({ shown: Schema.Int });

/**
 * @hime5 med-db.list-message.reveal-message
 * @stability experimental
 */
export const RevealMessage = UiSchema.TaggedEnum({ ReachedEnd: {} });

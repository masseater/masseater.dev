import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

/** @stability experimental */
export const ListMessage = UiSchema.TaggedEnum({
  ReachedEnd: {},
  TypedKeyword: { keyword: Schema.String },
  SubmittedKeyword: {},
});

/** @stability experimental */
export const ListModel = Schema.Struct({ shown: Schema.Int });

/** @stability experimental */
export const RevealMessage = UiSchema.TaggedEnum({ ReachedEnd: {} });

import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class SuggestFailed extends taggedError<SuggestFailed, { readonly brand: unique symbol }>()(
  "SuggestFailed",
  { message: Schema.String },
) {}

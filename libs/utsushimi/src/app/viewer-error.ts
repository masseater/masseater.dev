import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class ViewerError extends taggedError<ViewerError, { readonly brand: unique symbol }>()(
  "ViewerError",
  { reason: Schema.String },
) {}

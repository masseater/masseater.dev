import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class CaptureError extends taggedError<CaptureError, { readonly brand: unique symbol }>()(
  "CaptureError",
  {
    url: Schema.String,
    reason: Schema.String,
  },
) {}

import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class CameraError extends taggedError<CameraError, { readonly brand: unique symbol }>()(
  "CameraError",
  { reason: Schema.String },
) {}

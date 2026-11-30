import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class NicoError extends taggedError<NicoError, { readonly brand: unique symbol }>()(
  "NicoError",
  { message: Schema.String },
) {}

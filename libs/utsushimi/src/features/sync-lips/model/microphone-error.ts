import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class MicrophoneError extends taggedError<
  MicrophoneError,
  { readonly brand: unique symbol }
>()("MicrophoneError", { reason: Schema.String }) {}

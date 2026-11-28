import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class AvatarLoadError extends taggedError<
  AvatarLoadError,
  { readonly brand: unique symbol }
>()("AvatarLoadError", { url: Schema.String, reason: Schema.String }) {}

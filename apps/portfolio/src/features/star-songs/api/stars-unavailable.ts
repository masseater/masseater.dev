import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/** @stability experimental */
export class StarsUnavailable extends taggedError<
  StarsUnavailable,
  { readonly brand: unique symbol }
>()("StarsUnavailable", {}) {}

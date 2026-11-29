import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/** @stability experimental */
export class DataUnavailable extends taggedError<
  DataUnavailable,
  { readonly brand: unique symbol }
>()("DataUnavailable", { path: Schema.String }) {}

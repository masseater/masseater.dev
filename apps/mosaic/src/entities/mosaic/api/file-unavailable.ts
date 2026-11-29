import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/** @stability experimental */
export class FileUnavailable extends taggedError<
  FileUnavailable,
  { readonly brand: unique symbol }
>()("FileUnavailable", { path: Schema.String }) {}

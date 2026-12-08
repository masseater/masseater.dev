import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class MemoryRestricted extends taggedError<
  MemoryRestricted,
  { readonly brand: unique symbol }
>()("MemoryRestricted", { project: Schema.String, memoryName: Schema.String }) {}

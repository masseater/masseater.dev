import { Schema } from "effect";

const taggedError = Schema.TaggedError;

export class StoreFailed extends taggedError<StoreFailed, { readonly brand: unique symbol }>()(
  "StoreFailed",
  { reason: Schema.String },
) {}

export const storeFailed = (cause: unknown): StoreFailed =>
  StoreFailed.make({ reason: globalThis.String(cause) });

import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/**
 * A server answered 401 or 403.
 *
 * @internal
 */
export class PloverServerDenied extends taggedError<
  PloverServerDenied,
  { readonly brand: unique symbol }
>()("PloverServerDenied", { message: Schema.String }, { identifier: "PloverServerDenied" }) {}

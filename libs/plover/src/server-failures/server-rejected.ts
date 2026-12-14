import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/**
 * A server answered a status other than 2xx, 401, 403, 422 and 500.
 *
 * @internal
 */
export class PloverServerRejected extends taggedError<
  PloverServerRejected,
  { readonly brand: unique symbol }
>()("PloverServerRejected", { message: Schema.String }, { identifier: "PloverServerRejected" }) {}

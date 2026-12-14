import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/**
 * A server answered 500, or an RPC ended in a defect. The Worker already
 * logged it, so the browser does not send it.
 *
 * @internal
 */
export class PloverServerDefect extends taggedError<
  PloverServerDefect,
  { readonly brand: unique symbol }
>()("PloverServerDefect", { message: Schema.String }, { identifier: "PloverServerDefect" }) {}

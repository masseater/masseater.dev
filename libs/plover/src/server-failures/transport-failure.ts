import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/**
 * A request or the body of its response was lost on the way, such as when
 * the connection of the person dropped.
 *
 * @internal
 */
export class PloverTransportFailure extends taggedError<
  PloverTransportFailure,
  { readonly brand: unique symbol }
>()(
  "PloverTransportFailure",
  { message: Schema.String, cause: Schema.Defect() },
  { identifier: "PloverTransportFailure" },
) {}

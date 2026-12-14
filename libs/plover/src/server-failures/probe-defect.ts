import { Schema } from "effect";

const taggedError = Schema.TaggedError;

/**
 * The defect the probe of plover dies with on the Worker, carrying a cause
 * so that a check sees a cause in the stack.
 *
 * @internal
 */
export class PloverProbeDefect extends taggedError<
  PloverProbeDefect,
  { readonly brand: unique symbol }
>()(
  "PloverProbeDefect",
  { message: Schema.String, cause: Schema.Defect() },
  { identifier: "PloverProbeDefect" },
) {}

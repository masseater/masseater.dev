import { Schema } from "effect";
import type { HttpBody, HttpClientError } from "effect/http";

const taggedError = Schema.TaggedError;

/** @hime5 watashi.errors.reasons */
const REASONS = ["NotLoggedIn", "Api", "Secrets", "Masking", "Login", "Conflicts"] as const;

/** @internal */
export class WatashiFailed extends taggedError<WatashiFailed, { readonly brand: unique symbol }>()(
  "WatashiFailed",
  { reason: Schema.Literals(REASONS), message: Schema.String },
  { identifier: "WatashiFailed" },
) {}

/**
 * @hime5 watashi.errors.json-error
 * @internal
 */
export type JsonError =
  | WatashiFailed
  | HttpClientError.HttpClientError
  | HttpBody.HttpBodyError
  | Schema.SchemaError;

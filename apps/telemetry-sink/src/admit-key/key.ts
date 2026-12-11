import { Effect, Option, String as Str, pipe } from "effect";

import { sha256Hex } from "#/digest.ts";

/** @hime5 telemetry-sink.key.bearer-prefix */
const BEARER_PREFIX = "Bearer ";

/** @hime5 telemetry-sink.key.whitespace */
const WHITESPACE = /\s/u;

/** @hime5 telemetry-sink.key.no-header */
const NO_HEADER = "";

export const sha256 = (text: string): Effect.Effect<string> =>
  sha256Hex(new TextEncoder().encode(text));

export const presentedKey = (request: Request): Option.Option<string> => {
  const header = request.headers.get("authorization") ?? NO_HEADER;
  return pipe(
    Option.liftPredicate(header, Str.startsWith(BEARER_PREFIX)),
    Option.map(Str.slice(BEARER_PREFIX.length)),
    Option.filter((key) => Str.isNonEmpty(key) && !WHITESPACE.test(key)),
  );
};

export const admits = Effect.fn("admitKey.admits")(function* admits(
  request: Request,
  expected: string,
) {
  const key = presentedKey(request);
  if (Option.isNone(key)) {
    return false;
  }
  const digest = yield* sha256(key.value);
  return digest === expected;
});

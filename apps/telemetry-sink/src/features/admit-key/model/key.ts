import { groupOf } from "@r_masseater/node-repo/text";
import { Effect, Option } from "effect";

import { sha256Hex } from "#/shared/lib/digest.ts";

/** @hime5 telemetry-sink.key.bearer */
const BEARER = /^Bearer (?<key>\S+)$/u;

/** @hime5 telemetry-sink.key.no-header */
const NO_HEADER = "";

export const sha256 = (text: string): Effect.Effect<string> =>
  sha256Hex(new TextEncoder().encode(text));

export const presentedKey = (request: Request): Option.Option<string> => {
  const header = request.headers.get("authorization") ?? NO_HEADER;
  return groupOf("key")(BEARER.exec(header));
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

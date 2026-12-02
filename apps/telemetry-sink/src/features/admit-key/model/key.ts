import { Effect, Option, pipe } from "effect";

import { sha256Hex } from "#/shared/lib/digest.ts";

const BEARER = /^Bearer (?<key>\S+)$/u;
const NO_HEADER = "";

export const sha256 = (text: string): Effect.Effect<string> =>
  sha256Hex(new TextEncoder().encode(text));

const groupsOf = (matched: RegExpExecArray): Record<string, string> | undefined => matched.groups;

export const presentedKey = (request: Request): Option.Option<string> => {
  const header = request.headers.get("authorization") ?? NO_HEADER;
  return pipe(
    Option.fromNullishOr(BEARER.exec(header)),
    Option.flatMapNullishOr(groupsOf),
    Option.flatMapNullishOr((groups) => groups["key"]),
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

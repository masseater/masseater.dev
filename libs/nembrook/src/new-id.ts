import { Clock, Effect, Random, String as Str, pipe } from "effect";

const RADIX = 36;
const SALT_DIGITS = 4;
const NONE = 0;
const SALTS = RADIX ** SALT_DIGITS;

export const newId = (prefix: string): Effect.Effect<string> =>
  Effect.gen(function* fresh() {
    const now = yield* Clock.currentTimeMillis;
    const salt = yield* Random.nextIntBetween(NONE, SALTS);
    const tail = pipe(salt.toString(RADIX), Str.padStart(SALT_DIGITS, "0"));
    return `${prefix}${now.toString(RADIX)}${tail}`;
  });

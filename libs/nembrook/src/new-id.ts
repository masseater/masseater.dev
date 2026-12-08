import { Clock, Effect, Random, String as Str, pipe } from "effect";

/** @hime5 nembrook.new-id.radix */
const RADIX = 36;

/** @hime5 nembrook.new-id.salt-digits */
const SALT_DIGITS = 4;

/** @hime5 nembrook.new-id.none */
const NONE = 0;

/** @hime5 nembrook.new-id.salts */
const SALTS = RADIX ** SALT_DIGITS;

export const newId = (prefix: string): Effect.Effect<string> =>
  Effect.gen(function* fresh() {
    const now = yield* Clock.currentTimeMillis;
    const salt = yield* Random.nextIntBetween(NONE, SALTS);
    const tail = pipe(salt.toString(RADIX), Str.padStart(SALT_DIGITS, "0"));
    return `${prefix}${now.toString(RADIX)}${tail}`;
  });

import { Array as Arr, Effect, String as Str, pipe } from "effect";

const HEX = 16;
const HEX_WIDTH = 2;

const hexOf = (buffer: ArrayBuffer): string =>
  pipe(
    Arr.fromIterable(new Uint8Array(buffer)),
    Arr.map((byte) => Str.padStart(HEX_WIDTH, "0")(byte.toString(HEX))),
    Arr.join(""),
  );

export const sha256Hex = (bytes: BufferSource): Effect.Effect<string> =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", bytes)).pipe(Effect.map(hexOf));

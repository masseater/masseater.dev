import { Array as Arr, Effect, String as Str, pipe } from "effect";

/** @hime5 telemetry-sink.digest.hex-radix */
const HEX_RADIX = 16;

/** @hime5 telemetry-sink.digest.hex-width */
const HEX_WIDTH = 2;

const hexOf = (buffer: ArrayBuffer): string =>
  pipe(
    Arr.fromIterable(new Uint8Array(buffer)),
    Arr.map((byte) => Str.padStart(HEX_WIDTH, "0")(byte.toString(HEX_RADIX))),
    Arr.join(""),
  );

export const sha256Hex = (bytes: BufferSource): Effect.Effect<string> =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", bytes)).pipe(Effect.map(hexOf));

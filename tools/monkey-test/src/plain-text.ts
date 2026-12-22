import { stripVTControlCharacters } from "node:util";

import { Effect, Stream } from "effect";

/** @internal */
export const plainText = <Failure>(
  bytes: Stream.Stream<Uint8Array, Failure>,
): Effect.Effect<string, Failure> =>
  bytes.pipe(Stream.decodeText, Stream.mkString, Effect.map(stripVTControlCharacters));

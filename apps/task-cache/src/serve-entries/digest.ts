import { Effect } from "effect";
import { Hex } from "effect/encoding";

/** @hime5 task-cache.bytes.sha-256 */
const SHA_256 = "SHA-256";

export const digestOf = (bytes: Uint8Array): Effect.Effect<string> =>
  Effect.promise(() => crypto.subtle.digest(SHA_256, new Uint8Array(bytes))).pipe(
    Effect.map((digest) => Hex.encode(new Uint8Array(digest))),
  );

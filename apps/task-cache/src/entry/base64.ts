import { Effect, Result } from "effect";
import { Base64 } from "effect/encoding";

import { storeFailed } from "#/store-failed.ts";
import type { StoreFailed } from "#/store-failed.ts";

export const fromBase64 = (text: string): Effect.Effect<Uint8Array, StoreFailed> =>
  Result.match(Base64.decode(text), {
    onFailure: (error) => error.pipe(storeFailed, Effect.fail),
    onSuccess: (bytes) => Effect.succeed(bytes),
  });

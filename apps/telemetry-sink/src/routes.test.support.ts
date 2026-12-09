import { Array as Arr, Effect, MutableHashMap } from "effect";
import { TestClock } from "effect/testing";

import { BatchStore } from "#/batch-store.ts";
import type { Bucket, Limiter } from "#/batch-store.ts";
import { KeyDigest } from "#/config/index.ts";
import { sha256Hex } from "#/digest.ts";

import { routed } from "./routes.ts";

/** @hime5 telemetry-sink.routes.test.support.origin */
const ORIGIN = "https://telemetry.masseater.dev";

/** @hime5 telemetry-sink.routes.test.support.now */
const NOW = Date.parse("2026-12-02T05:00:00Z");

/** @hime5 telemetry-sink.routes.test.support.key */
export const KEY = "test-key";

/** @hime5 telemetry-sink.routes.test.support.open */
const OPEN: Limiter = { limit: () => Promise.resolve({ success: true }) };

/** @hime5 telemetry-sink.routes.test.support.flooded */
export const FLOODED: Limiter = { limit: () => Promise.resolve({ success: false }) };

/** @hime5 telemetry-sink.routes.test.support.memory-bucket */
export interface MemoryBucket extends Bucket {
  readonly keys: () => readonly string[];
}

export const memoryBucket = (): MemoryBucket => {
  const kept = MutableHashMap.empty<string, ArrayBuffer>();
  return {
    keys: () => kept.pipe(MutableHashMap.keys, Arr.fromIterable),
    put: (key, value) => Promise.resolve(MutableHashMap.set(kept, key, value)),
  };
};

export const served = Effect.fn("test.served")(function* served(
  request: Request,
  bucket: Bucket,
  limiter: Limiter = OPEN,
) {
  const digest = yield* sha256Hex(new TextEncoder().encode(KEY));
  yield* TestClock.setTime(NOW);
  return yield* routed(request).pipe(
    Effect.provideService(BatchStore, {
      BUCKET: bucket,
      LIMITER: limiter,
      OTLP_LIMITER: limiter,
    }),
    Effect.provideService(KeyDigest, digest),
  );
});

export const keyed = (path: string, init: RequestInit = {}, key = KEY): Request =>
  new Request(`${ORIGIN}${path}`, { ...init, headers: { authorization: `Bearer ${key}` } });

export const anonymous = (path: string): Request => new Request(`${ORIGIN}${path}`);

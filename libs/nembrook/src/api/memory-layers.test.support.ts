import { Array as Arr, Effect, Layer, Option, pipe } from "effect";

import { ChunkCache } from "./chunk-cache.ts";
import type { ChunkCacheShape, Samples } from "./chunk-cache.ts";
import { memoryStore } from "./memory-store.ts";
import type { Seed } from "./memory-store.ts";
import { Store } from "./store.ts";

/** @hime5 nembrook.api.memory-layers.test.memory-keep */
const MEMORY_KEEP = 48;

/** @hime5 nembrook.api.memory-layers.test.none */
const NONE = 0;

const inMemory = (): ChunkCacheShape => {
  const kept = new Map<string, Samples>();
  return {
    get: (key) => Effect.sync(() => Option.fromNullishOr(kept.get(key))),
    put: (key, samples) =>
      Effect.sync(() => {
        kept.delete(key);
        kept.set(key, samples);
        for (const old of pipe(
          [...kept.keys()],
          Arr.take(Math.max(NONE, kept.size - MEMORY_KEEP)),
        )) {
          kept.delete(old);
        }
      }),
  };
};

/** @hime5 nembrook.api.memory-layers.test.chunk-cache-memory */
export const chunkCacheMemory = Layer.sync(ChunkCache, inMemory);

export const storeMemory = (seeds: readonly Seed[]): Layer.Layer<Store> =>
  Layer.effect(Store, memoryStore(seeds));

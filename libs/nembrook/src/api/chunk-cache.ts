import { Array as Arr, Clock, Context, Effect, Layer, Option, Order, pipe } from "effect";
import { createStore, delMany, entries, get, set } from "idb-keyval";
import type { UseStore } from "idb-keyval";

/** @hime5 nembrook.api.chunk-cache.samples */
export type Samples = readonly [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>];

/** @hime5 nembrook.api.chunk-cache.chunk-cache-shape */
export interface ChunkCacheShape {
  readonly get: (key: string) => Effect.Effect<Option.Option<Samples>>;
  readonly put: (key: string, samples: Samples) => Effect.Effect<void>;
}

/** @hime5 nembrook.chunk-cache.keep */
const KEEP = 160;

/** @hime5 nembrook.chunk-cache.memory-keep */
const MEMORY_KEEP = 48;

/** @hime5 nembrook.chunk-cache.none */
const NONE = 0;

/** @hime5 nembrook.chunk-cache.data */
const DATA = "nembrook-chunks";

/** @hime5 nembrook.chunk-cache.index */
const INDEX = "nembrook-chunk-times";

/** @hime5 nembrook.chunk-cache.store */
const STORE = "kept";

const byTime = Order.mapInput(Order.Number, ([, at]: readonly [string, number]) => at);

const forgotten = (index: UseStore, data: UseStore): Effect.Effect<void, string> =>
  Effect.gen(function* prune() {
    const times = yield* Effect.tryPromise({
      try: () => entries<string, number>(index),
      catch: String,
    });
    const oldest = pipe(
      times,
      Arr.sortBy(byTime),
      Arr.take(Math.max(NONE, times.length - KEEP)),
      Arr.map(([key]) => key),
    );
    yield* Effect.tryPromise({ try: () => delMany(oldest, data), catch: String });
    yield* Effect.tryPromise({ try: () => delMany(oldest, index), catch: String });
  });

const inDatabase = (): ChunkCacheShape => {
  const data = createStore(DATA, STORE);
  const index = createStore(INDEX, STORE);
  return {
    get: (key) =>
      Effect.tryPromise({ try: () => get<Samples>(key, data), catch: String }).pipe(
        Effect.map(Option.fromNullishOr),
        Effect.orElseSucceed(() => Option.none<Samples>()),
      ),
    put: (key, samples) =>
      Effect.gen(function* putChunk() {
        const at = yield* Clock.currentTimeMillis;
        yield* Effect.tryPromise({ try: () => set(key, samples, data), catch: String });
        yield* Effect.tryPromise({ try: () => set(key, at, index), catch: String });
        yield* forgotten(index, data);
      }).pipe(Effect.ignore),
  };
};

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

export class ChunkCache extends Context.Service<ChunkCache, ChunkCacheShape>()(
  "@masseater.dev/nembrook/api/chunk-cache/ChunkCache",
) {
  public static readonly memory = Layer.sync(ChunkCache, inMemory);

  public static readonly browser = Layer.sync(ChunkCache, inDatabase);
}

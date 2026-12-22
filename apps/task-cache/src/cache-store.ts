import type { D1Database } from "@cloudflare/workers-types";
import { drizzleD1Layer } from "@r_masseater/plover/d1";
import type { d1Outbox } from "@r_masseater/plover/d1";
import type { writeRequestMetric } from "@r_masseater/workers-otel/analytics-engine";
import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import { Context, Effect, Layer } from "effect";
import type { Option } from "effect";

import { CacheDb } from "./cache-db.ts";
import { storeFailed } from "./store-failed.ts";

type D1Drizzle = Parameters<typeof d1Outbox>[0];

type AnalyticsEngineDatasetLike = Parameters<typeof writeRequestMetric>[0];

/** @hime5 task-cache.cache-store.limiter */
export type Limiter = Readonly<{
  limit: (options: Readonly<{ key: string }>) => Promise<Readonly<{ success: boolean }>>;
}>;

/** @hime5 task-cache.cache-store.range */
export type Range = Readonly<{ offset: number; length: number }>;

/** @hime5 task-cache.cache-store.stored-object */
export type StoredObject = Readonly<{
  body: ReadableStream;
  arrayBuffer: () => Promise<ArrayBuffer>;
}>;

/** @hime5 task-cache.cache-store.object-store */
export type ObjectStore = Readonly<{
  get: (key: string, options: Readonly<{ range: Range }>) => Promise<StoredObject | null>;
  put: (key: string, value: Uint8Array<ArrayBuffer>) => Promise<unknown>;
  delete: (keys: readonly string[]) => Promise<void>;
}>;

/** @hime5 task-cache.cache-store.response-store */
export type ResponseStore = Readonly<{
  match: (url: string) => Effect.Effect<Option.Option<Uint8Array<ArrayBuffer>>>;
  put: (url: string, body: Uint8Array<ArrayBuffer>) => Effect.Effect<void>;
}>;

/** @hime5 task-cache.cache-store.bindings */
export type CacheBindings = Readonly<{
  DB: D1Database;
  BUCKET: ObjectStore;
  LIMITER: Limiter;
  RESPONSES: ResponseStore;
  REQUEST_METRICS?: AnalyticsEngineDatasetLike;
}>;

/** @hime5 task-cache.cache-store.store */
export type Store = Readonly<{
  db: D1Drizzle["db"];
  bucket: ObjectStore;
  limiter: Limiter;
  responses: ResponseStore;
}>;

export class CacheStore extends Context.Service<CacheStore, Store>()(
  "task-cache/cache-store/CacheStore",
) {}

const cacheStoreOf = (bindings: CacheBindings): Layer.Layer<CacheStore> =>
  Layer.effect(
    CacheStore,
    Effect.gen(function* store() {
      const { db } = yield* CacheDb;
      return {
        db,
        bucket: bindings.BUCKET,
        limiter: bindings.LIMITER,
        responses: bindings.RESPONSES,
      };
    }),
  ).pipe(Layer.provide(drizzleD1Layer(CacheDb, bindings.DB, {})));

export const withCacheStore =
  (bindings: CacheBindings) =>
  <Success, Failure, Requirements>(
    effect: Effect.Effect<Success, Failure, Requirements>,
  ): Effect.Effect<Success, Failure, Exclude<Requirements, CacheStore>> =>
    cacheStoreOf(bindings).pipe(
      Layer.build,
      Effect.flatMap((context) => Effect.provideContext(effect, context)),
      Effect.scoped,
    );

export const queried = Effect.fn(function* queried<Found>(
  query: (db: Store["db"]) => Effect.Effect<Found, EffectDrizzleQueryError>,
) {
  const { db } = yield* CacheStore;
  return yield* query(db).pipe(Effect.mapError(storeFailed));
});

export const inBucket = Effect.fn(function* inBucket<Found>(
  call: (bucket: ObjectStore) => Promise<Found>,
) {
  const { bucket } = yield* CacheStore;
  return yield* Effect.tryPromise({ try: () => call(bucket), catch: storeFailed });
});

export const limited = Effect.fn(function* limited(key: string) {
  const { limiter } = yield* CacheStore;
  const outcome = yield* Effect.promise(() => limiter.limit({ key }));
  return !outcome.success;
});

export const answeredBefore = (
  url: string,
): Effect.Effect<Option.Option<Uint8Array<ArrayBuffer>>, never, CacheStore> =>
  CacheStore.pipe(Effect.flatMap(({ responses }) => responses.match(url)));

export const rememberAnswer = (
  url: string,
  body: Uint8Array<ArrayBuffer>,
): Effect.Effect<void, never, CacheStore> =>
  CacheStore.pipe(Effect.flatMap(({ responses }) => responses.put(url, body)));

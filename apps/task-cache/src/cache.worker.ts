import {
  AnalyticsEngine,
  CronEventSourceLive,
  D1,
  R2,
  RateLimitBinding,
  Telemetry,
  Worker,
  cron,
} from "@alchemy.run/cloudflare";
import { Effect, Layer, Logger } from "effect";
import { HttpServerRequest, toWeb } from "effect/http/HttpServerRequest";
import { fromWeb } from "effect/http/HttpServerResponse";

import { CACHE_HOST, PREFIX } from "#/app-name.ts";
import { withCacheStore } from "#/cache-store.ts";
import { datasetOf, objectStoreOf, responseStoreOf } from "#/raw-bindings.ts";
import { Index, LIMITER, Objects, RequestMetrics, SWEEP_CRON } from "#/resources.ts";
import { sweep } from "#/sweep-entries/index.ts";

import { fetchCache } from "./cache.ts";

/** @hime5 task-cache.cache-worker.web-request */
const webRequest = HttpServerRequest.pipe(Effect.flatMap((request) => toWeb(request)));

/** @hime5 task-cache.cache-worker.bindings */
const bindings = Layer.mergeAll(
  Telemetry(),
  D1.QueryDatabaseBinding,
  R2.ReadWriteBucketBinding,
  AnalyticsEngine.WriteDatasetBinding,
  RateLimitBinding,
  CronEventSourceLive,
  Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]),
);

export default class CacheWorker extends Worker<CacheWorker>()(
  "Cache",
  {
    main: import.meta.url,
    limits: { cpuMs: 1000 },
    name: `${PREFIX}worker`,
    logpush: true,
    domain: CACHE_HOST,
    workersDev: false,
  },
  Effect.gen(function* cache() {
    const db = yield* D1.QueryDatabase(Index);
    const bucket = yield* R2.ReadWriteBucket(Objects);
    const metrics = yield* AnalyticsEngine.WriteDataset(RequestMetrics);
    const limiter = yield* LIMITER;
    const env = Effect.all(
      {
        DB: db.raw,
        BUCKET: bucket.raw.pipe(Effect.map(objectStoreOf)),
        LIMITER: limiter.raw,
        RESPONSES: Effect.sync(() => caches.default).pipe(Effect.map(responseStoreOf)),
        REQUEST_METRICS: metrics.raw.pipe(Effect.map(datasetOf)),
      },
      { concurrency: 1 },
    );
    yield* cron(SWEEP_CRON, () =>
      env.pipe(Effect.flatMap((bound) => sweep.pipe(withCacheStore(bound)))),
    );
    return {
      fetch: Effect.all([webRequest, env], { concurrency: 1 }).pipe(
        Effect.flatMap(([request, bound]) => fetchCache(request, bound)),
        Effect.map((response) => fromWeb(response)),
        Effect.orDie,
      ),
    };
  }).pipe(Effect.provide(bindings)),
) {}

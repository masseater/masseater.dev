import { AnalyticsEngine, D1, R2, Workers } from "@alchemy.run/cloudflare";
import type { InferEnv } from "@alchemy.run/cloudflare";
import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { RemovalPolicy, Stack } from "alchemy";
import { Effect, Hash } from "effect";

import { APP_NAME, CACHE_HOST, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { LIMITS, SECONDS_PER_DAY } from "./src/config/index.ts";

/** @hime5 task-cache.alchemy.run.orphan-grace-days */
const ORPHAN_GRACE_DAYS = 1;

/** @hime5 task-cache.alchemy.run.sweep-cron */
const SWEEP_CRON = "*/30 * * * *";

/** @hime5 task-cache.alchemy.run.request-metrics-dataset */
const REQUEST_METRICS_DATASET = "masseater_dev_task_cache_request_metrics";

/** @hime5 task-cache.alchemy.run.limiter */
const LIMITER = Workers.RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: LIMITS.requestsPerMinute, period: 60 },
});

/** @hime5 task-cache.alchemy.run.worker */
const worker = Effect.gen(function* worker() {
  const DB = yield* D1.Database("Index", { migrations: "./drizzle" }).pipe(RemovalPolicy.protect());
  const BUCKET = yield* R2.Bucket("Objects", {
    name: `${PREFIX}objects`,
    lifecycleRules: [
      {
        id: "expire",
        deleteObjectsTransition: {
          condition: {
            type: "Age",
            maxAge: (LIMITS.retentionDays + ORPHAN_GRACE_DAYS) * SECONDS_PER_DAY,
          },
        },
      },
    ],
  }).pipe(RemovalPolicy.protect());
  const REQUEST_METRICS = yield* AnalyticsEngine.Dataset("RequestMetrics", {
    dataset: REQUEST_METRICS_DATASET,
  });
  return yield* Workers.Worker("Cache", {
    limits: { cpuMs: 1000 },
    name: `${PREFIX}worker`,
    main: "./src/cache.ts",
    logpush: true,
    domain: CACHE_HOST,
    workersDev: false,
    crons: [SWEEP_CRON],
    env: { DB, BUCKET, LIMITER, REQUEST_METRICS },
  });
});

export type CacheEnv = InferEnv<typeof worker>;

/** @hime5 task-cache.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.01, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    const { url } = yield* worker;
    yield* requireAppPrefix;
    return { url };
  }),
);

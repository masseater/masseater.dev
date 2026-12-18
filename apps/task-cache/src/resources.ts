import { AnalyticsEngine, D1, R2, RateLimit } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { Hash } from "effect";

import { APP_NAME, PREFIX } from "#/app-name.ts";
import { LIMITS, SECONDS_PER_DAY } from "#/config/index.ts";

/** @hime5 task-cache.resources.orphan-grace-days */
const ORPHAN_GRACE_DAYS = 1;

/** @hime5 task-cache.resources.sweep-cron */
export const SWEEP_CRON = "*/30 * * * *";

/** @hime5 task-cache.resources.request-metrics-dataset */
const REQUEST_METRICS_DATASET = "masseater_dev_task_cache_request_metrics";

/** @hime5 task-cache.resources.index */
export const Index = D1.Database("Index", { migrations: "./drizzle" }).pipe(
  RemovalPolicy.protect(),
);

/** @hime5 task-cache.resources.objects */
export const Objects = R2.Bucket("Objects", {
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

/** @hime5 task-cache.resources.request-metrics */
export const RequestMetrics = AnalyticsEngine.Dataset("RequestMetrics", {
  dataset: REQUEST_METRICS_DATASET,
});

/** @hime5 task-cache.resources.limiter */
export const LIMITER = RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: LIMITS.requestsPerMinute, period: 60 },
});

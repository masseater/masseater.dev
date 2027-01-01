import { AnalyticsEngine, D1, R2, RateLimit } from "@alchemy.run/cloudflare";
import { japanBucket } from "@r_masseater/cloudflare-site/japan-bucket";
import { japanDatabase } from "@r_masseater/cloudflare-site/japan-database";
import { RemovalPolicy } from "alchemy";
import { Hash, Option } from "effect";

import { APP_NAME, PREFIX } from "#/app-name.ts";
import { LIMITS, SECONDS_PER_DAY } from "#/config/index.ts";

/** @hime5 task-cache.resources.orphan-grace-days */
const ORPHAN_GRACE_DAYS = 1;

/** @hime5 task-cache.resources.sweep-cron */
export const SWEEP_CRON = "*/30 * * * *";

/** @hime5 task-cache.resources.request-metrics-dataset */
const REQUEST_METRICS_DATASET = "masseater_dev_task_cache_request_metrics";

/** @hime5 task-cache.resources.index */
export const Index = japanDatabase("Index", {
  name: Option.some(`${PREFIX}index`),
  migrations: "./drizzle",
});

/** @hime5 task-cache.resources.index-before-japan */
export const IndexBeforeJapan = D1.Database("Index", { migrations: "./drizzle" }).pipe(
  RemovalPolicy.retain(),
);

/** @hime5 task-cache.resources.lifecycle-rules */
const LIFECYCLE_RULES: R2.BucketLifecycleRule[] = [
  {
    id: "expire",
    deleteObjectsTransition: {
      condition: {
        type: "Age",
        maxAge: (LIMITS.retentionDays + ORPHAN_GRACE_DAYS) * SECONDS_PER_DAY,
      },
    },
  },
];

/** @hime5 task-cache.resources.objects */
export const Objects = japanBucket("Objects", {
  name: `${PREFIX}objects`,
  lifecycleRules: Option.some(LIFECYCLE_RULES),
});

/** @hime5 task-cache.resources.objects-before-japan */
export const ObjectsBeforeJapan = R2.Bucket("Objects", {
  name: `${PREFIX}objects`,
  lifecycleRules: LIFECYCLE_RULES,
}).pipe(RemovalPolicy.retain());

/** @hime5 task-cache.resources.request-metrics */
export const RequestMetrics = AnalyticsEngine.Dataset("RequestMetrics", {
  dataset: REQUEST_METRICS_DATASET,
});

/** @hime5 task-cache.resources.limiter */
export const LIMITER = RateLimit("LIMITER", {
  namespaceId: Math.abs(Hash.string(APP_NAME)),
  simple: { limit: LIMITS.requestsPerMinute, period: 60 },
});

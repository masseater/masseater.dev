import { R2 } from "@alchemy.run/cloudflare";
import { japanBucket } from "@r_masseater/cloudflare-site/japan-bucket";
import { RemovalPolicy } from "alchemy";
import { Option } from "effect";

import { PREFIX } from "#/app-name.ts";
import { LIMITS, SECONDS_PER_DAY } from "#/config/index.ts";

/** @hime5 telemetry-sink.batches-bucket.lifecycle-rules */
const LIFECYCLE_RULES: R2.BucketLifecycleRule[] = [
  {
    id: "expire",
    deleteObjectsTransition: {
      condition: { type: "Age", maxAge: LIMITS.retentionDays * SECONDS_PER_DAY },
    },
  },
];

/** @hime5 telemetry-sink.batches-bucket.batches */
export const Batches = japanBucket("Batches", {
  name: `${PREFIX}batches`,
  lifecycleRules: Option.some(LIFECYCLE_RULES),
});

/** @hime5 telemetry-sink.batches-bucket.batches-before-japan */
export const BatchesBeforeJapan = R2.Bucket("Batches", {
  name: `${PREFIX}batches`,
  lifecycleRules: LIFECYCLE_RULES,
}).pipe(RemovalPolicy.retain());

import { R2 } from "@alchemy.run/cloudflare";
import { publicBucketTag } from "@masseater.dev/exposure-protocol/public-bucket";
import { RemovalPolicy } from "alchemy";
import { map } from "alchemy/Output";
import type { Output } from "alchemy/Output";
import { Array as Arr, Effect, pipe } from "effect";

import { JAPAN_BUCKET_HINT } from "#/shared/config/index.ts";

export interface PublicSiteBucketProps {
  readonly hosts: readonly string[];
  readonly after: Output;
}

export const publicSiteBucket = Effect.fn("publicSiteBucket")(function* publicSiteBucket(
  id: string,
  { hosts, after }: PublicSiteBucketProps,
) {
  const domains = pipe(
    hosts,
    Arr.map((name) => ({ name })),
  );
  const bucket = yield* R2.Bucket(id, {
    locationHint: JAPAN_BUCKET_HINT,
    domains: after.pipe(map(() => domains)),
  }).pipe(RemovalPolicy.protect());
  const tags = bucket.bucketName.pipe(map((name) => [publicBucketTag(name)]));
  return { bucket, tags };
});

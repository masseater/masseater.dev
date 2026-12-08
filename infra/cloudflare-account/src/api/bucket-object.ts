import { Resource as defineResource } from "alchemy";
import type { Redacted } from "effect";

const BUCKET_OBJECT = "MasseaterDev.BucketObject";

export type BucketObjectResource = defineResource<
  typeof BUCKET_OBJECT,
  Readonly<{ bucketName: string; key: string; value: Redacted.Redacted }>,
  Readonly<{ accountId: string; bucketName: string; key: string }>
>;

export const BucketObject = defineResource<BucketObjectResource>(BUCKET_OBJECT);

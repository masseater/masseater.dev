import { CloudflareEnvironment } from "@alchemy.run/cloudflare";
import { deleteBucketObject, uploadBucketObject } from "@distilled.cloud/cloudflare/r2";
import { succeed } from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Effect, Redacted } from "effect";

/** @hime5 cloudflare-account.bucket-object.bucket-object */
const BUCKET_OBJECT = "MasseaterDev.BucketObject";

export type BucketObjectResource = Resource<
  typeof BUCKET_OBJECT,
  Readonly<{ bucketName: string; key: string; value: Redacted.Redacted }>,
  Readonly<{ accountId: string; bucketName: string; key: string }>
>;

export const BucketObject = Resource<BucketObjectResource>(BUCKET_OBJECT);

/**
 * @hime5 cloudflare-account.bucket-object.bucket-object-provider
 * @internal
 */
export const bucketObjectProvider = succeed(BucketObject, {
  reconcile: ({ news }) =>
    Effect.gen(function* reconcileBucketObject() {
      const { accountId } = yield* yield* CloudflareEnvironment;
      yield* uploadBucketObject({
        accountId,
        bucketName: news.bucketName,
        objectName: news.key,
        body: Redacted.value(news.value),
        contentType: "text/plain",
      });
      return { accountId, bucketName: news.bucketName, key: news.key };
    }),
  delete: ({ output }) =>
    deleteBucketObject({
      accountId: output.accountId,
      bucketName: output.bucketName,
      objectName: output.key,
    }).pipe(
      Effect.asVoid,
      Effect.catchTags({ NoSuchBucket: () => Effect.void, NoSuchKey: () => Effect.void }),
    ),
});

import { CloudflareEnvironment, providers, state } from "@alchemy.run/cloudflare";
import { deleteBucketObject, uploadBucketObject } from "@distilled.cloud/cloudflare/r2";
import { withWorkersTracing } from "@r_masseater/masseater-utils/workers-tracing/alchemy";
import type { TracingOptions } from "@r_masseater/masseater-utils/workers-tracing/alchemy";
import { succeed as succeedProvider } from "alchemy/Provider";
import { Effect, Layer, Redacted } from "effect";

import { BucketObject } from "#/shared/api/index.ts";
import { TRACE_DESTINATION } from "#/shared/config/index.ts";

const accountIdOf = Effect.flatten(CloudflareEnvironment).pipe(
  Effect.map(({ accountId }) => accountId),
);

const bucketObjectProvider = succeedProvider(BucketObject, {
  reconcile: ({ news }) =>
    accountIdOf.pipe(
      Effect.flatMap((accountId) =>
        uploadBucketObject({
          accountId,
          bucketName: news.bucketName,
          objectName: news.key,
          body: Redacted.value(news.value),
          contentType: "text/plain",
        }).pipe(Effect.as({ accountId, bucketName: news.bucketName, key: news.key })),
      ),
    ),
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

export type Sampling = Pick<TracingOptions, "traceSampleRate" | "logSampleRate">;

const tracedAt = (sampling: Sampling): ReturnType<typeof withWorkersTracing> =>
  withWorkersTracing({ destinations: [TRACE_DESTINATION], ...sampling });

const cloudflareProviders = tracedAt({})(providers());

/** @internal */
export const tracedStackProps = {
  providers: bucketObjectProvider.pipe(Layer.provideMerge(cloudflareProviders)),
  state: state(),
};

/** @internal */
export const sampledStackProps = (sampling: Sampling): typeof tracedStackProps => {
  const sampled = tracedAt(sampling)(providers());
  return {
    providers: bucketObjectProvider.pipe(Layer.provideMerge(sampled)),
    state: state(),
  };
};

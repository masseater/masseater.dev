import { CloudflareEnvironment, providers, state } from "@alchemy.run/cloudflare";
import { deleteBucketObject, uploadBucketObject } from "@distilled.cloud/cloudflare/r2";
import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import type { TracingOptions } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import { succeed as succeedProvider } from "alchemy/Provider";
import { Effect, Layer, Redacted } from "effect";

import { BucketObject } from "#/api/index.ts";
import { TRACE_DESTINATION } from "#/config/index.ts";

/** @hime5 cloudflare-account.traced-providers.account-id-of */
const accountIdOf = Effect.flatten(CloudflareEnvironment).pipe(
  Effect.map(({ accountId }) => accountId),
);

/** @hime5 cloudflare-account.traced-providers.bucket-object-provider */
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

/** @hime5 cloudflare-account.traced-providers.cloudflare-providers */
const cloudflareProviders = tracedAt({})(providers());

/** @hime5 cloudflare-account.traced-providers.state-observability */
const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/**
 * @hime5 cloudflare-account.traced-providers.traced-stack-props
 * @internal
 */
export const tracedStackProps = {
  providers: bucketObjectProvider.pipe(Layer.provideMerge(cloudflareProviders)),
  state: state({ observability: STATE_OBSERVABILITY }),
};

/** @internal */
export const sampledStackProps = (sampling: Sampling): typeof tracedStackProps => {
  const sampled = tracedAt(sampling)(providers());
  return {
    providers: bucketObjectProvider.pipe(Layer.provideMerge(sampled)),
    state: state({ observability: STATE_OBSERVABILITY }),
  };
};

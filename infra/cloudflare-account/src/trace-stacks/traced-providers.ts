import { CloudflareEnvironment, SecretsStore, providers, state } from "@alchemy.run/cloudflare";
import { deleteBucketObject, uploadBucketObject } from "@distilled.cloud/cloudflare/r2";
import { demotedRateOf } from "@masseater.dev/governor-demotions";
import { PloverProbeSecret, clientSourceMapsProvider } from "@masseater.dev/plover/stack";
import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import type { TracingOptions } from "@r_masseater/workers-otel/workers-tracing/alchemy";
import { succeed as succeedProvider } from "alchemy/Provider";
import { Effect, Layer, Redacted } from "effect";

import { BucketObject } from "#/api/index.ts";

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

/** @hime5 cloudflare-account.traced-providers.probe-secret */
const probeSecret = Layer.succeed(
  PloverProbeSecret,
  SecretsStore.Secret.ref("HubPLOVER_PROBE_SECRET", {
    stack: "masseater-dev-credential-broker",
    stage: "prod",
  }),
);

/** @hime5 cloudflare-account.traced-providers.plover-providers */
const ploverProviders = Layer.mergeAll(bucketObjectProvider, clientSourceMapsProvider, probeSecret);

export type Sampling = Pick<TracingOptions, "traceSampleRate" | "logSampleRate">;

/** @hime5 cloudflare-account.traced-providers.demoted-rate */
/** @hime5 cloudflare-account.traced-providers.read-rate */
type ReadRate = ReturnType<typeof demotedRateOf>;

const demotedRate = (
  scriptName: string,
): Effect.Effect<
  Effect.Success<ReadRate>,
  Effect.Error<ReadRate>,
  Effect.Services<ReadRate> | CloudflareEnvironment
> => accountIdOf.pipe(Effect.flatMap((accountId) => demotedRateOf(accountId, scriptName)));

/** @hime5 cloudflare-account.traced-providers.cloudflare-providers */
const cloudflareProviders = withWorkersTracing({ demotedRate })(providers());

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
  providers: ploverProviders.pipe(Layer.provideMerge(cloudflareProviders)),
  state: state({ observability: STATE_OBSERVABILITY }),
};

/** @internal */
export const sampledStackProps = (sampling: Sampling): typeof tracedStackProps => {
  const sampled = withWorkersTracing({ ...sampling, demotedRate })(providers());
  return {
    providers: ploverProviders.pipe(Layer.provideMerge(sampled)),
    state: state({ observability: STATE_OBSERVABILITY }),
  };
};

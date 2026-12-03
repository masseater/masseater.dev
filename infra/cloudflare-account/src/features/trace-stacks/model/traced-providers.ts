import { CloudflareEnvironment, providers, state } from "@alchemy.run/cloudflare";
import { deleteNamespaceValue, putNamespaceValue } from "@distilled.cloud/cloudflare/kv";
import { withWorkersTracing } from "@r_masseater/masseater-utils/workers-tracing/alchemy";
import { succeed as succeedProvider } from "alchemy/Provider";
import { Effect, Layer, Redacted } from "effect";

import { KvValue } from "#/shared/api/index.ts";
import { TRACE_DESTINATION } from "#/shared/config/index.ts";

const tracedProviders = withWorkersTracing({ destinations: [TRACE_DESTINATION] });

const accountIdOf = Effect.flatten(CloudflareEnvironment).pipe(
  Effect.map(({ accountId }) => accountId),
);

const kvValueProvider = succeedProvider(KvValue, {
  reconcile: ({ news }) =>
    accountIdOf.pipe(
      Effect.flatMap((accountId) =>
        putNamespaceValue({
          accountId,
          namespaceId: news.namespaceId,
          keyName: news.key,
          value: Redacted.value(news.value),
        }).pipe(Effect.as({ accountId, namespaceId: news.namespaceId, key: news.key })),
      ),
    ),
  delete: ({ output }) =>
    deleteNamespaceValue({
      accountId: output.accountId,
      namespaceId: output.namespaceId,
      keyName: output.key,
    }).pipe(
      Effect.asVoid,
      Effect.catchTag("NamespaceNotFound", () => Effect.void),
    ),
});

const cloudflareProviders = tracedProviders(providers());

/** @internal */
export const tracedStackProps = {
  providers: kvValueProvider.pipe(Layer.provideMerge(cloudflareProviders)),
  state: state(),
};

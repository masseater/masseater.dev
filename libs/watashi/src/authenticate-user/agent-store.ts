import {
  agentCredentialsBucket,
  mcpAccessClientIdKey,
  mcpAccessClientSecretKey,
} from "@masseater.dev/exposure-protocol/service-token";
import type { Option } from "effect";
import { Effect, Redacted } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import type { HttpClientError } from "effect/http";

import type { AgentStore, ServiceToken } from "#/config/index.ts";

/** @hime5 watashi.agent-store.cloudflare-api */
const CLOUDFLARE_API = "https://api.cloudflare.com/client/v4";

const objectRequest =
  (store: AgentStore) =>
  (key: string): HttpClientRequest.HttpClientRequest =>
    HttpClientRequest.get(
      `${CLOUDFLARE_API}/accounts/${store.accountId}/r2/buckets/${agentCredentialsBucket()}/objects/${key}`,
    ).pipe(HttpClientRequest.bearerToken(Redacted.value(store.apiToken)));

const objectText =
  (store: AgentStore) =>
  (key: string): Effect.Effect<string, HttpClientError.HttpClientError, HttpClient.HttpClient> =>
    HttpClient.HttpClient.pipe(
      Effect.map(HttpClient.filterStatusOk),
      Effect.flatMap((client) => client.execute(objectRequest(store)(key))),
      Effect.flatMap((response) => response.text),
    );

/** @internal */
export const storedServiceToken = (
  store: AgentStore,
): Effect.Effect<Option.Option<ServiceToken>, never, HttpClient.HttpClient> =>
  Effect.all(
    {
      id: objectText(store)(mcpAccessClientIdKey()),
      secret: objectText(store)(mcpAccessClientSecretKey()).pipe(Effect.map(Redacted.make)),
    },
    { concurrency: 2 },
  ).pipe(
    Effect.tapError((failure) => Effect.logWarning("agent_store.unreadable", failure)),
    Effect.option,
  );

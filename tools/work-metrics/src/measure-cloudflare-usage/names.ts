import { Array as Arr, Effect, Record, Schema, pipe } from "effect";
import type { Redacted } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

/** @hime5 work-metrics.names.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.names.page-size */
const PAGE_SIZE = 100;

/** @hime5 work-metrics.names.named */
type Named = readonly [string, string];

/** @hime5 work-metrics.names.databases */
const Databases = Schema.Struct({
  result: Schema.Array(Schema.Struct({ uuid: Schema.String, name: Schema.String })),
});

/** @hime5 work-metrics.names.queues */
const Queues = Schema.Struct({
  result: Schema.Array(Schema.Struct({ queue_id: Schema.String, queue_name: Schema.String })),
});

const listed = Effect.fn(function* listed<Value extends Schema.Codec<unknown, unknown>>({
  path,
  codec,
  bearer,
}: Readonly<{ path: string; codec: Value; bearer: Redacted.Redacted }>) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.get(path).pipe(
    HttpClientRequest.setUrlParams({ per_page: String(PAGE_SIZE) }),
    HttpClientRequest.bearerToken(bearer),
  );
  const response = yield* client.execute(request);
  return yield* HttpClientResponse.schemaBodyJson(codec)(response);
});

const readNames = Effect.fn(function* readNames({
  account,
  bearer,
}: Readonly<{ account: string; bearer: Redacted.Redacted }>) {
  const databases = yield* listed({
    path: `${API}/${account}/d1/database`,
    codec: Databases,
    bearer,
  });
  const queues = yield* listed({ path: `${API}/${account}/queues`, codec: Queues, bearer });
  const databaseNames = pipe(
    databases.result,
    Arr.map((database): Named => [database.uuid, database.name]),
  );
  const queueNames = pipe(
    queues.result,
    Arr.map((queue): Named => [queue.queue_id, queue.queue_name]),
  );
  return Record.fromEntries([...databaseNames, ...queueNames]);
});

const namesOrNone = (
  scope: Readonly<{ account: string; bearer: Redacted.Redacted }>,
): Effect.Effect<Readonly<Record<string, string>>, never, HttpClient.HttpClient> =>
  readNames(scope).pipe(
    Effect.tapError((failure) => Effect.logWarning("resource_names.unreadable", failure)),
    Effect.orElseSucceed(() => Record.empty<string, string>()),
  );

/** @internal */
export const resourceNames = namesOrNone;

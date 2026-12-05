import { Credentials, formatHeaders } from "@distilled.cloud/cloudflare/Credentials";
import { Effect, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

const PER_PAGE = 100;

const WorkerVersion = Schema.Struct({
  id: Schema.String,
  created_on: Schema.String,
});

const VersionPage = Schema.Struct({
  result: Schema.Array(WorkerVersion),
  result_info: Schema.Struct({ total_pages: Schema.Number }),
});

export type WorkerVersion = Readonly<{ id: string; createdOn: string }>;

export type Target = Readonly<{ accountId: string; workerId: string }>;

const versionsUrl = (apiBaseUrl: string, { accountId, workerId }: Target): string =>
  `${apiBaseUrl}/accounts/${accountId}/workers/workers/${workerId}/versions`;

const execute = (build: (apiBaseUrl: string) => HttpClientRequest.HttpClientRequest) =>
  Effect.gen(function* send() {
    const resolve = yield* Credentials;
    const credentials = yield* resolve;
    const request = HttpClientRequest.setHeaders(
      build(credentials.apiBaseUrl),
      formatHeaders(credentials),
    );
    return yield* HttpClient.execute(request).pipe(
      Effect.flatMap(HttpClientResponse.filterStatusOk),
    );
  });

const pageOf = (target: Target, page: number) =>
  execute((apiBaseUrl) =>
    HttpClientRequest.get(versionsUrl(apiBaseUrl, target), {
      urlParams: { page: page.toString(), per_page: PER_PAGE.toString() },
    }),
  ).pipe(Effect.flatMap(HttpClientResponse.schemaBodyJson(VersionPage)));

export const listWorkerVersions = Effect.fn("cloudflare.list_worker_versions")(function* listAll(
  target: Target,
) {
  const first = yield* pageOf(target, 1);
  const rest = yield* Effect.forEach(
    Array.from({ length: Math.max(first.result_info.total_pages - 1, 0) }, (_, index) => index + 2),
    (page) => pageOf(target, page),
    { concurrency: 1 },
  );
  return [first, ...rest].flatMap(({ result }) =>
    result.map(({ id, created_on }): WorkerVersion => ({ id, createdOn: created_on })),
  );
});

export const deleteWorkerVersion = Effect.fn("cloudflare.delete_worker_version")(function* remove(
  target: Target,
  versionId: string,
) {
  yield* execute((apiBaseUrl) =>
    HttpClientRequest.delete(`${versionsUrl(apiBaseUrl, target)}/${versionId}`),
  );
});

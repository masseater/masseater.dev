import { Credentials, formatHeaders } from "@distilled.cloud/cloudflare/Credentials";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

const PER_PAGE = 100;
const FIRST_PAGE = 1;
const NEXT = 1;

const VersionEntry = Schema.Struct({ id: Schema.String, created_on: Schema.String });

const VersionPage = Schema.Struct({
  result: Schema.Array(VersionEntry),
  result_info: Schema.Struct({ total_pages: Schema.Finite }),
});

const taggedError = Schema.TaggedError;

/** @internal */
export class WorkerVersionsFailed extends taggedError<
  WorkerVersionsFailed,
  { readonly brand: unique symbol }
>()("WorkerVersionsFailed", { message: Schema.String }) {}

/** @internal */
export type WorkerVersion = Readonly<{ id: string; createdOn: string }>;

/** @internal */
export type Target = Readonly<{ accountId: string; workerId: string }>;

type Request = (apiBaseUrl: string) => HttpClientRequest.HttpClientRequest;

const versionsUrl = (apiBaseUrl: string, { accountId, workerId }: Target): string =>
  `${apiBaseUrl}/accounts/${accountId}/workers/workers/${workerId}/versions`;

const failed = (cause: unknown): WorkerVersionsFailed =>
  WorkerVersionsFailed.make({ message: String(cause) });

const send = <Value>(
  request: Request,
  read: (
    response: HttpClientResponse.HttpClientResponse,
  ) => Effect.Effect<Value, WorkerVersionsFailed, HttpClient.HttpClient>,
): Effect.Effect<Value, WorkerVersionsFailed, Credentials | HttpClient.HttpClient> =>
  Effect.gen(function* sendRequest() {
    const resolve = yield* Credentials;
    const credentials = yield* resolve.pipe(Effect.mapError(failed));
    const response = yield* request(credentials.apiBaseUrl).pipe(
      HttpClientRequest.setHeaders(formatHeaders(credentials)),
      HttpClient.execute,
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.mapError(failed),
    );
    return yield* read(response);
  });

const versionOf = ({ id, created_on }: typeof VersionEntry.Type): WorkerVersion => ({
  id,
  createdOn: created_on,
});

const versionsFrom = (
  target: Target,
  page: number,
): Effect.Effect<
  readonly WorkerVersion[],
  WorkerVersionsFailed,
  Credentials | HttpClient.HttpClient
> =>
  send(
    (apiBaseUrl) =>
      HttpClientRequest.get(versionsUrl(apiBaseUrl, target), {
        urlParams: { page: page.toString(), per_page: PER_PAGE.toString() },
      }),
    (response) =>
      HttpClientResponse.schemaBodyJson(VersionPage)(response).pipe(Effect.mapError(failed)),
  ).pipe(
    Effect.flatMap(({ result, result_info }) => {
      const versions = pipe(result, Arr.map(versionOf));
      if (page >= result_info.total_pages) {
        return Effect.succeed(versions);
      }
      return versionsFrom(target, page + NEXT).pipe(
        Effect.map((later) => Arr.appendAll(versions, later)),
      );
    }),
  );

/** @internal */
export const listWorkerVersions = (
  target: Target,
): Effect.Effect<
  readonly WorkerVersion[],
  WorkerVersionsFailed,
  Credentials | HttpClient.HttpClient
> => versionsFrom(target, FIRST_PAGE);

/** @internal */
export const deleteWorkerVersion = (
  target: Target,
  versionId: string,
): Effect.Effect<void, WorkerVersionsFailed, Credentials | HttpClient.HttpClient> =>
  send(
    (apiBaseUrl) => HttpClientRequest.delete(`${versionsUrl(apiBaseUrl, target)}/${versionId}`),
    () => Effect.void,
  );

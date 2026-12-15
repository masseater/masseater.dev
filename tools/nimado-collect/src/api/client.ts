import { Array as Arr, Effect, Option, Schedule, String as Str, pipe } from "effect";
import type { Duration, Schema } from "effect";
import {
  Headers,
  HttpClient,
  HttpClientError,
  HttpClientRequest,
  HttpClientResponse,
} from "effect/http";

/** @hime5 nimado-collect.client.user-agent */
const USER_AGENT = "nimado/0.0 (+https://masseater.dev/nimado/)";

/** @hime5 nimado-collect.client.retries */
const RETRIES = 3;

/** @hime5 nimado-collect.client.body-excerpt */
const BODY_EXCERPT = 20_000;

/** @hime5 nimado-collect.client.body-start */
const BODY_START = 0;

/** @hime5 nimado-collect.client.reported-headers */
const REPORTED_HEADERS = ["server", "cf-mitigated", "cf-ray", "content-type"];

const headerLines = (response: HttpClientResponse.HttpClientResponse): string =>
  pipe(
    REPORTED_HEADERS,
    Arr.map((name) =>
      pipe(
        Headers.get(response.headers, name),
        Option.map((value) => `${name}: ${value}`),
      ),
    ),
    Arr.getSomes,
    Arr.join("\n"),
  );

const describe =
  (response: HttpClientResponse.HttpClientResponse) =>
  (body: string): HttpClientError.HttpClientError => {
    const reason = new HttpClientError.StatusCodeError({
      response,
      request: response.request,
      description: `${headerLines(response)}\n${Str.slice(BODY_START, BODY_EXCERPT)(body)}`,
    });
    return new HttpClientError.HttpClientError({ reason });
  };

const okOrFail = (
  response: HttpClientResponse.HttpClientResponse,
): Effect.Effect<HttpClientResponse.HttpClientResponse, HttpClientError.HttpClientError> =>
  HttpClientResponse.filterStatusOk(response).pipe(
    Effect.catchTag("HttpClientError", () =>
      response.text.pipe(
        Effect.orElseSucceed(() => ""),
        Effect.map(describe(response)),
        Effect.flip,
      ),
    ),
  );

/** @internal */
export const getJson = Effect.fn("http.get")(function* fetchJson<Codec extends Schema.Constraint>({
  codec,
  url,
  params,
  backoff,
}: Readonly<{
  codec: Codec;
  url: string;
  params: Readonly<Record<string, string>>;
  backoff: Duration.Duration;
}>) {
  const client = yield* HttpClient.HttpClient;
  const request = pipe(
    HttpClientRequest.get(url),
    HttpClientRequest.setUrlParams(params),
    HttpClientRequest.setHeader("User-Agent", USER_AGENT),
    HttpClientRequest.acceptJson,
  );
  const response = yield* client
    .execute(request)
    .pipe(
      Effect.provideService(HttpClient.TracerPropagationEnabled, false),
      Effect.flatMap(okOrFail),
      Effect.retry({ schedule: Schedule.exponential(backoff), times: RETRIES }),
    );
  return yield* HttpClientResponse.schemaBodyJson(codec)(response);
});

import { Config, Effect, Redacted } from "effect";
import type { Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import type { HttpBody, HttpClientError } from "effect/http";

/** @hime5 repository-ci.github.api */
const API = "https://api.github.com";

/** @hime5 repository-ci.github.headers */
const HEADERS = {
  accept: "application/vnd.github+json",
  "user-agent": "masseater.dev",
  "x-github-api-version": "2022-11-28",
};

/** @hime5 repository-ci.github.failure */
type Failure =
  | Config.ConfigError
  | HttpBody.HttpBodyError
  | HttpClientError.HttpClientError
  | Schema.SchemaError;

type Answered<Codec extends Schema.Constraint> = Effect.Effect<
  Codec["Type"],
  Failure,
  Codec["DecodingServices"] | HttpClient.HttpClient
>;

const requestTo = Effect.fn(function* requestTo(method: "GET" | "POST", path: string) {
  const repository = yield* Config.String("GITHUB_REPOSITORY");
  const token = yield* Config.Redacted("GH_TOKEN").pipe(
    Config.orElse(() => Config.Redacted("GITHUB_TOKEN")),
  );
  return HttpClientRequest.make(method)(`${API}/repos/${repository}/${path}`).pipe(
    HttpClientRequest.bearerToken(Redacted.value(token)),
    HttpClientRequest.setHeaders(HEADERS),
  );
});

const execute = Effect.fn(function* execute(request: HttpClientRequest.HttpClientRequest) {
  const client = yield* HttpClient.HttpClient;
  const response = yield* client.execute(request);
  return yield* HttpClientResponse.filterStatusOk(response);
});

/** @internal */
export const getJson =
  <Codec extends Schema.Constraint>(schema: Codec) =>
  (path: string): Answered<Codec> =>
    requestTo("GET", path).pipe(
      Effect.flatMap(execute),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
    );

/** @internal */
export const postJson =
  <Codec extends Schema.Constraint>(schema: Codec) =>
  ({ path, body }: Readonly<{ path: string; body: unknown }>): Answered<Codec> =>
    requestTo("POST", path).pipe(
      Effect.flatMap(HttpClientRequest.bodyJson(body)),
      Effect.flatMap(execute),
      Effect.flatMap(HttpClientResponse.schemaBodyJson(schema)),
    );

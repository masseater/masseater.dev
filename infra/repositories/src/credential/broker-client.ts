import { Config, Effect, Option, Redacted, Schedule, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { CREDENTIAL_BROKER_AUDIENCE } from "#/config/index.ts";

/** @hime5 repositories.broker-client.broker */
const BROKER = "https://credentials.masseater.dev/";

/** @hime5 repositories.broker-client.retries */
const RETRIES = 3;

/** @hime5 repositories.credential.broker-client.id-token */
const IdToken = Schema.Struct({ value: Schema.String });

const send = Effect.fn(function* send(request: HttpClientRequest.HttpClientRequest) {
  const client = yield* HttpClient.HttpClient;
  const response = yield* client.execute(request);
  return yield* HttpClientResponse.filterStatusOk(response);
});

/** @hime5 repositories.broker-client.id-token */
const idToken = Effect.gen(function* idToken() {
  const url = yield* Config.String("ACTIONS_ID_TOKEN_REQUEST_URL");
  const requestToken = yield* Config.Redacted("ACTIONS_ID_TOKEN_REQUEST_TOKEN");
  const request = HttpClientRequest.get(`${url}&audience=${CREDENTIAL_BROKER_AUDIENCE}`).pipe(
    HttpClientRequest.bearerToken(Redacted.value(requestToken)),
  );
  const response = yield* send(request);
  const { value } = yield* HttpClientResponse.schemaBodyJson(IdToken)(response);
  return value;
});

const issuedBy = Effect.fn(function* issuedBy(
  request: Readonly<{ only: string; field: string; oidc: string }>,
) {
  const post = HttpClientRequest.post(`${BROKER}?only=${request.only}`).pipe(
    HttpClientRequest.bearerToken(request.oidc),
  );
  const response = yield* send(post).pipe(Effect.retry(Schedule.recurs(RETRIES)));
  const body = yield* HttpClientResponse.schemaBodyJson(
    Schema.Record(Schema.String, Schema.Unknown),
  )(response);
  return Option.filter(
    Option.fromNullishOr(body[request.field]),
    (value): value is string => typeof value === "string" && value !== "",
  );
});

/**
 * @hime5 repositories.broker-client.broker-id-token
 * @internal
 */
export const brokerIdToken = idToken;

/** @hime5 repositories.broker-client.sending */
type Sending = Readonly<{ path: string; oidc: string; body: string }>;

/** @internal */
export const sendToBroker = Effect.fn(function* sendToBroker({ path, oidc, body }: Sending) {
  const post = HttpClientRequest.post(`${BROKER}${path}`).pipe(
    HttpClientRequest.bearerToken(oidc),
    HttpClientRequest.bodyText(body, "application/json"),
  );
  const response = yield* send(post).pipe(Effect.retry(Schedule.recurs(RETRIES)));
  return yield* response.text;
});

/** @internal */
export const issued = issuedBy;

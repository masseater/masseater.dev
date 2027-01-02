import { Context, Effect, Match, Redacted, Schedule } from "effect";
import type { Duration } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";

/**
 * @hime5 watashi.api.credential
 * @internal
 */
export type Credential =
  | Readonly<{ kind: "bearer"; token: Redacted.Redacted }>
  | Readonly<{ kind: "service"; id: string; secret: Redacted.Redacted }>;

/**
 * @hime5 watashi.api.target
 * @internal
 */
export type Target = Readonly<{ url: string; credential: Credential }>;

/** @hime5 watashi.api.retries */
const RETRIES = 3;

/**
 * @hime5 watashi.api.retry-delay
 * @internal
 */
export const RetryDelay = Context.Reference<Duration.Input>("watashi/RetryDelay", {
  defaultValue: () => "1 second",
});

const signed = (
  credential: Credential,
): ((request: HttpClientRequest.HttpClientRequest) => HttpClientRequest.HttpClientRequest) =>
  Match.value(credential).pipe(
    Match.discriminatorsExhaustive("kind")({
      bearer: ({ token }) => HttpClientRequest.bearerToken(Redacted.value(token)),
      service: ({ id, secret }) =>
        HttpClientRequest.setHeaders({
          "cf-access-client-id": id,
          "cf-access-client-secret": Redacted.value(secret),
        }),
    }),
  );

const watashiClient = Effect.fn(function* watashiClient(
  target: Target,
): Effect.fn.Return<HttpClient.HttpClient, never, HttpClient.HttpClient> {
  const base = yield* HttpClient.HttpClient;
  const delay = yield* RetryDelay;
  return base.pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(target.url)),
    HttpClient.mapRequest(signed(target.credential)),
    HttpClient.retryTransient({
      retryOn: "errors-and-responses",
      schedule: Schedule.exponential(delay),
      times: RETRIES,
    }),
  );
});

/** @internal */
export const asWatashi =
  (target: Target) =>
  <Value, Failure, Requirement>(
    effect: Effect.Effect<Value, Failure, Requirement>,
  ): Effect.Effect<Value, Failure, Requirement | HttpClient.HttpClient> =>
    Effect.provideServiceEffect(effect, HttpClient.HttpClient, watashiClient(target));

import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";
import { get } from "effect/http/HttpClient";
import { filterStatusOk } from "effect/http/HttpClientResponse";
import { createLocalJWKSet } from "jose";
import type { JWTVerifyGetKey } from "jose";

/** @hime5 repositories.github-jwks.issuer */
export const ISSUER = "https://token.actions.githubusercontent.com";

/** @hime5 repositories.github-jwks.jwks-url */
const JWKS_URL = `${ISSUER}/.well-known/jwks`;

/** @hime5 repositories.github-jwks.stored-key */
const STORED_KEY = "github-actions";

/** @hime5 repositories.github-jwks.fetch-limit */
const FETCH_LIMIT = "10 seconds";

/** @hime5 repositories.github-jwks.jwks-store */
export type JwksStore = Readonly<{
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string) => Promise<void>;
}>;

/** @hime5 repositories.github-jwks.jwks-env */
export type JwksEnv = Readonly<{ GITHUB_JWKS: JwksStore }>;

/** @hime5 repositories.github-jwks.jwk */
const Jwk = Schema.StructWithRest(Schema.Struct({ kty: Schema.String, kid: Schema.String }), [
  Schema.Record(Schema.String, Schema.Unknown),
]);

/** @hime5 repositories.github-jwks.key-set */
const KeySet = Schema.fromJsonString(Schema.Struct({ keys: Schema.Array(Jwk) }));

type Keys = typeof KeySet.Type;

/** @hime5 repositories.github-jwks.stored */
type Stored = Readonly<{ text: string; keys: Keys }>;

const taggedError = Schema.TaggedError;

export class JwksUnavailable extends taggedError<
  JwksUnavailable,
  { readonly brand: unique symbol }
>()("JwksUnavailable", {
  reason: Schema.String,
}) {}

const unavailable = (error: unknown): JwksUnavailable =>
  JwksUnavailable.make({ reason: String(error) });

const stored = (store: JwksStore): Effect.Effect<Option.Option<Stored>> =>
  Effect.gen(function* readStored() {
    const value = yield* Effect.tryPromise({
      try: () => store.get(STORED_KEY),
      catch: unavailable,
    });
    const text = yield* Effect.fromNullishOr(value);
    const keys = yield* Schema.decodeEffect(KeySet)(text);
    return { text, keys };
  }).pipe(Effect.option);

/** @hime5 repositories.github-jwks.download */
const download = get(JWKS_URL).pipe(
  Effect.flatMap(filterStatusOk),
  Effect.flatMap((response) => response.text),
  Effect.flatMap(Schema.decodeEffect(KeySet)),
  Effect.timeout(FETCH_LIMIT),
);

/** @hime5 repositories.github-jwks.fetching */
const fetching = runner(fetchHttpClient);

/** @hime5 repositories.github-jwks.published */
const published: Effect.Effect<Keys, JwksUnavailable> = Effect.tryPromise({
  try: () => fetching(download),
  catch: unavailable,
});

const remember = (store: JwksStore, text: string): Effect.Effect<void> =>
  Effect.tryPromise({ try: () => store.put(STORED_KEY, text), catch: unavailable }).pipe(
    Effect.catchCause((cause) => Effect.logWarning("jwks.store_failed", cause)),
  );

const sameText =
  (text: string) =>
  (previous: Stored): boolean =>
    previous.text === text;

const refreshed = (
  store: JwksStore,
  previous: Option.Option<Stored>,
): Effect.Effect<Keys, JwksUnavailable> =>
  Effect.gen(function* refreshKeys() {
    const keys = yield* published;
    const text = yield* Schema.encodeEffect(KeySet)(keys).pipe(Effect.mapError(unavailable));
    if (!pipe(previous, Option.exists(sameText(text)))) {
      yield* remember(store, text);
    }
    return keys;
  });

const covers =
  (kid: Option.Option<string>) =>
  ({ keys }: Stored): boolean =>
    Option.match(kid, {
      onNone: () => true,
      onSome: (wanted) =>
        pipe(
          keys.keys,
          Arr.some((key) => key.kid === wanted),
        ),
    });

export const keysFor = (
  store: JwksStore,
  kid: Option.Option<string>,
): Effect.Effect<JWTVerifyGetKey, JwksUnavailable> =>
  Effect.gen(function* lookUpKeys() {
    const found = yield* stored(store);
    const keys = yield* pipe(
      found,
      Option.filter(covers(kid)),
      Option.match({
        onSome: (known) => Effect.succeed(known.keys),
        onNone: () => refreshed(store, found),
      }),
    );
    return createLocalJWKSet({ keys: [...keys.keys] });
  });

export const refreshJwks = (store: JwksStore): Effect.Effect<void> =>
  stored(store).pipe(
    Effect.flatMap((found) => refreshed(store, found)),
    Effect.asVoid,
    Effect.catchTag("JwksUnavailable", ({ reason }) =>
      Effect.logWarning("jwks.unavailable").pipe(Effect.annotateLogs({ reason })),
    ),
  );

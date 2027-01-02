import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";
import { get } from "effect/http/HttpClient";
import { filterStatusOk } from "effect/http/HttpClientResponse";
import { createLocalJWKSet } from "jose";
import type { JWTVerifyGetKey } from "jose";

import { readRow, writeRow } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.github-jwks.issuer */
export const ISSUER = "https://token.actions.githubusercontent.com";

/** @hime5 repositories.github-jwks.jwks-url */
const JWKS_URL = `${ISSUER}/.well-known/jwks`;

/** @hime5 repositories.github-jwks.stored-key */
const STORED_KEY = "github_actions_jwks";

/** @hime5 repositories.github-jwks.fetch-limit */
const FETCH_LIMIT = "10 seconds";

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

const stored = Effect.fn(
  function* stored(env: AppStoreEnv): Effect.fn.Return<Option.Option<Stored>, Schema.SchemaError> {
    const row = yield* readRow({ env, name: STORED_KEY });
    return yield* Option.match(row, {
      onNone: () => Effect.succeedNone,
      onSome: (text) =>
        Schema.decodeEffect(KeySet)(text).pipe(Effect.map((keys) => Option.some({ text, keys }))),
    });
  },
  Effect.catchCause((cause) =>
    Effect.logWarning("jwks.read_failed", cause).pipe(Effect.as(Option.none())),
  ),
);

/** @hime5 repositories.github-jwks.download */
const download = get(JWKS_URL).pipe(
  Effect.flatMap(filterStatusOk),
  Effect.flatMap((response) => response.text),
  Effect.flatMap(Schema.decodeEffect(KeySet)),
  Effect.timeout(FETCH_LIMIT),
);

const fetching = runner(fetchHttpClient);

/** @hime5 repositories.github-jwks.published */
const published: Effect.Effect<Keys, JwksUnavailable> = Effect.tryPromise({
  try: () => fetching(download),
  catch: unavailable,
});

const remember = (env: AppStoreEnv, text: string): Effect.Effect<void> =>
  writeRow({ env, name: STORED_KEY, value: text }).pipe(
    Effect.catchCause((cause) => Effect.logWarning("jwks.store_failed", cause)),
  );

const sameText =
  (text: string) =>
  (previous: Stored): boolean =>
    previous.text === text;

const refreshed = Effect.fn(function* refreshed(
  env: AppStoreEnv,
  previous: Option.Option<Stored>,
): Effect.fn.Return<Keys, JwksUnavailable> {
  const keys = yield* published;
  const text = yield* Schema.encodeEffect(KeySet)(keys).pipe(Effect.mapError(unavailable));
  if (!pipe(previous, Option.exists(sameText(text)))) {
    yield* remember(env, text);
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

export const keysFor = Effect.fn(function* keysFor(
  env: AppStoreEnv,
  kid: Option.Option<string>,
): Effect.fn.Return<JWTVerifyGetKey, JwksUnavailable> {
  const found = yield* stored(env);
  const keys = yield* pipe(
    found,
    Option.filter(covers(kid)),
    Option.match({
      onSome: (known) => Effect.succeed(known.keys),
      onNone: () => refreshed(env, found),
    }),
  );
  return createLocalJWKSet({ keys: [...keys.keys] });
});

export const refreshJwks = (env: AppStoreEnv): Effect.Effect<void> =>
  stored(env).pipe(
    Effect.flatMap((found) => refreshed(env, found)),
    Effect.asVoid,
    Effect.catchTag("JwksUnavailable", ({ reason }) =>
      Effect.logWarning("jwks.unavailable").pipe(Effect.annotateLogs({ reason })),
    ),
  );

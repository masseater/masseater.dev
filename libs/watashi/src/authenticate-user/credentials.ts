import { Clock, Effect, FileSystem, Option, Path, Redacted, Result, Schema } from "effect";
import type { PlatformError } from "effect";

import { postForm } from "#/api/index.ts";
import type { JsonError } from "#/errors.ts";
import type { HttpServices as Services } from "#/services.ts";

/** @hime5 watashi.credentials.credentials-shape */
const CredentialsShape = Schema.Struct({
  tokenEndpoint: Schema.String,
  clientId: Schema.String,
  resource: Schema.String,
  accessToken: Schema.String,
  refreshToken: Schema.optionalKey(Schema.String),
  expiresAt: Schema.Finite,
});

/** @internal */
export type OAuthCredentials = typeof CredentialsShape.Type;

/** @hime5 watashi.credentials.credentials-file */
const CredentialsFile = Schema.fromJsonString(CredentialsShape);

const decodeCredentials = Schema.decodeUnknownOption(CredentialsFile);

const encodeCredentials = Schema.encodeEffect(CredentialsFile);

/**
 * @hime5 watashi.credentials.token-shape
 * @internal
 */
export const TokenShape = Schema.Struct({
  access_token: Schema.String,
  refresh_token: Schema.optionalKey(Schema.String),
  expires_in: Schema.optionalKey(Schema.Finite),
});

/** @internal */
export type TokenResponse = typeof TokenShape.Type;

/**
 * @hime5 watashi.credentials.credentials-error
 * @internal
 */
export type CredentialsError = JsonError | PlatformError.PlatformError;

/** @hime5 watashi.credentials.refresh-margin-millis */
const REFRESH_MARGIN_MILLIS = 60_000;

/** @hime5 watashi.credentials.default-expires-in-seconds */
const DEFAULT_EXPIRES_IN_SECONDS = 3600;

/** @hime5 watashi.credentials.millis-per-second */
const MILLIS_PER_SECOND = 1000;

/** @hime5 watashi.credentials.owner-only */
const OWNER_ONLY = 0o600;

const credentialsPath = (home: string): Effect.Effect<string, never, Path.Path> =>
  Effect.service(Path.Path).pipe(Effect.map((path) => path.join(home, "oauth.json")));

/** @internal */
export const loadCredentials = Effect.fn(function* loadCredentials(
  home: string,
): Effect.fn.Return<
  Option.Option<OAuthCredentials>,
  PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
> {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* credentialsPath(home);
  const text = yield* fs.readFileString(file).pipe(
    Effect.asSome,
    Effect.catchReason("PlatformError", "NotFound", () => Effect.succeedNone),
  );
  return text.pipe(Option.flatMap(decodeCredentials));
});

/** @internal */
export const saveCredentials = Effect.fn(function* saveCredentials(
  saved: Readonly<{ home: string; credentials: OAuthCredentials }>,
): Effect.fn.Return<void, CredentialsError, FileSystem.FileSystem | Path.Path> {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* credentialsPath(saved.home);
  yield* fs.makeDirectory(saved.home, { recursive: true });
  const text = yield* encodeCredentials(saved.credentials);
  yield* fs.writeFileString(file, text, { mode: OWNER_ONLY });
  yield* fs.chmod(file, OWNER_ONLY);
});

/** @internal */
export const forgetCredentials = Effect.fn(function* forgetCredentials(
  home: string,
): Effect.fn.Return<void, PlatformError.PlatformError, FileSystem.FileSystem | Path.Path> {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* credentialsPath(home);
  yield* fs.remove(file, { force: true });
});

const expiresInMillisOf = (token: TokenResponse): number =>
  Option.getOrElse(Option.fromNullishOr(token.expires_in), () => DEFAULT_EXPIRES_IN_SECONDS) *
  MILLIS_PER_SECOND;

/** @internal */
export const credentialsOf = (
  issued: Readonly<{
    base: Pick<OAuthCredentials, "tokenEndpoint" | "clientId" | "resource" | "refreshToken">;
    token: TokenResponse;
    now: number;
  }>,
): OAuthCredentials => {
  const refreshToken = issued.token.refresh_token ?? issued.base.refreshToken;
  return {
    tokenEndpoint: issued.base.tokenEndpoint,
    clientId: issued.base.clientId,
    resource: issued.base.resource,
    accessToken: issued.token.access_token,
    ...Option.match(Option.fromNullishOr(refreshToken), {
      onNone: () => ({}),
      onSome: (value) => ({ refreshToken: value }),
    }),
    expiresAt: issued.now + expiresInMillisOf(issued.token),
  };
};

const isFresh =
  (now: number) =>
  (credentials: OAuthCredentials): boolean =>
    credentials.expiresAt - REFRESH_MARGIN_MILLIS > now;

const accessOf = (credentials: OAuthCredentials): Redacted.Redacted =>
  Redacted.make(credentials.accessToken);

/** @hime5 watashi.credentials.refresh */
type Refresh = Readonly<{
  home: string;
  credentials: OAuthCredentials;
  refreshToken: string;
  now: number;
}>;

const refreshed = (
  current: Refresh,
): Effect.Effect<Redacted.Redacted, CredentialsError, Services> =>
  postForm({
    schema: TokenShape,
    url: current.credentials.tokenEndpoint,
    form: {
      grant_type: "refresh_token",
      refresh_token: current.refreshToken,
      client_id: current.credentials.clientId,
      resource: current.credentials.resource,
    },
  }).pipe(
    Effect.map((token) => credentialsOf({ base: current.credentials, token, now: current.now })),
    Effect.tap((credentials) => saveCredentials({ home: current.home, credentials })),
    Effect.map(accessOf),
  );

const freshAccess =
  (now: number) =>
  (saved: Option.Option<OAuthCredentials>): Option.Option<Redacted.Redacted> =>
    saved.pipe(Option.filter(isFresh(now)), Option.map(accessOf));

const reloaded = (
  current: Refresh,
): Effect.Effect<
  Option.Option<Redacted.Redacted>,
  PlatformError.PlatformError,
  FileSystem.FileSystem | Path.Path
> => loadCredentials(current.home).pipe(Effect.map(freshAccess(current.now)));

const refresh = Effect.fn(function* refresh(
  current: Refresh,
): Effect.fn.Return<Option.Option<Redacted.Redacted>, CredentialsError, Services> {
  const attempt = yield* Effect.result(refreshed(current));
  if (Result.isSuccess(attempt)) {
    return Option.some(attempt.success);
  }
  const saved = yield* reloaded(current);
  if (Option.isSome(saved)) {
    return saved;
  }
  return yield* attempt.failure;
});

const renew = Effect.fn(function* renew(
  home: string,
  credentials: OAuthCredentials,
): Effect.fn.Return<Option.Option<Redacted.Redacted>, CredentialsError, Services> {
  const now = yield* Clock.currentTimeMillis;
  if (isFresh(now)(credentials)) {
    return Option.some(accessOf(credentials));
  }
  const refreshToken = Option.fromNullishOr(credentials.refreshToken);
  if (Option.isNone(refreshToken)) {
    return Option.none();
  }
  return yield* refresh({ home, credentials, refreshToken: refreshToken.value, now });
});

/** @internal */
export const freshAccessToken = (
  home: string,
): Effect.Effect<Option.Option<Redacted.Redacted>, CredentialsError, Services> =>
  loadCredentials(home).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (credentials) => renew(home, credentials),
      }),
    ),
  );

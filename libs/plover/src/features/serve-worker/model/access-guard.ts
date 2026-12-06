import { Array as Arr, Config, Effect, MutableHashMap, Option, String as Str, pipe } from "effect";
import type { Scope } from "effect";
import { HttpServerRequest, HttpServerResponse } from "effect/http";
import type { HttpServerError } from "effect/http";
import { createRemoteJWKSet, jwtVerify } from "jose";
import type { JWTVerifyGetKey } from "jose";

import type { AnyApp } from "#/shared/model/index.ts";

const HEADER = "cf-access-jwt-assertion";

const FORBIDDEN = 403;

const ALGORITHMS = ["RS256"];

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

const PORT = /:\d+$/u;

/** @internal */
export type AccessSettings = Readonly<{ teamDomain: string; audience: string }>;

/** @internal */
export type Arrival = Readonly<{ host: string; token: Option.Option<string> }>;

/** @internal */
export type KeysOf = (teamDomain: string) => JWTVerifyGetKey;

const UNSET =
  "This app is private, but its Worker has no ACCESS_TEAM_DOMAIN and ACCESS_AUDIENCE. Put a Cloudflare Access application in front of it and bind both.";

const MISSING = "This app is private. Open it through Cloudflare Access.";

const REJECTED = "The Cloudflare Access token of this request is not valid for this app.";

const issuerOf = (teamDomain: string): string => `https://${teamDomain}`;

const isLocal = (host: string): boolean => LOCAL_HOSTS.has(pipe(host, Str.replace(PORT, "")));

const verified = (
  token: string,
  { teamDomain, audience }: AccessSettings,
  keysOf: KeysOf,
): Effect.Effect<Option.Option<string>> =>
  Effect.tryPromise({
    try: () =>
      jwtVerify(token, keysOf(teamDomain), {
        issuer: issuerOf(teamDomain),
        audience,
        algorithms: ALGORITHMS,
      }),
    catch: () => REJECTED,
  }).pipe(
    Effect.as(Option.none<string>()),
    Effect.orElseSucceed(() => Option.some(REJECTED)),
  );

/** @internal */
export const refusal = (
  { host, token }: Arrival,
  access: Option.Option<AccessSettings>,
  keysOf: KeysOf,
): Effect.Effect<Option.Option<string>> => {
  if (isLocal(host)) {
    return Effect.succeedNone;
  }
  return Option.match(access, {
    onNone: () => Effect.succeedSome(UNSET),
    onSome: (settings) =>
      Option.match(token, {
        onNone: () => Effect.succeedSome(MISSING),
        onSome: (found) => verified(found, settings, keysOf),
      }),
  });
};

const keySets = MutableHashMap.empty<string, JWTVerifyGetKey>();

const remoteKeys: KeysOf = (teamDomain) =>
  pipe(
    MutableHashMap.get(keySets, teamDomain),
    Option.getOrElse(() => {
      const keys = createRemoteJWKSet(new URL(`${issuerOf(teamDomain)}/cdn-cgi/access/certs`));
      MutableHashMap.set(keySets, teamDomain, keys);
      return keys;
    }),
  );

const accessSettings = Config.all({
  teamDomain: Config.String("ACCESS_TEAM_DOMAIN"),
  audience: Config.String("ACCESS_AUDIENCE"),
}).pipe(Config.option);

/** @internal */
export const isPrivate = (apps: readonly Pick<AnyApp, "visibility">[]): boolean =>
  pipe(
    apps,
    Arr.some((app) => app.visibility === "private"),
  );

type Fetch = Effect.Effect<
  HttpServerResponse.HttpServerResponse,
  HttpServerError.HttpServerError,
  Scope.Scope | HttpServerRequest.HttpServerRequest
>;

/** @internal */
export const accessGuarded = (fetch: Fetch): Fetch =>
  Effect.gen(function* guarded() {
    const request = yield* HttpServerRequest.HttpServerRequest;
    const access = yield* accessSettings.pipe(Effect.orElseSucceed(Option.none));
    const arrival = {
      host: request.headers["host"] ?? "",
      token: Option.fromNullishOr(request.headers[HEADER]),
    };
    const refused = yield* refusal(arrival, access, remoteKeys).pipe(
      Effect.withSpan("plover.access"),
    );
    return yield* Option.match(refused, {
      onNone: () => fetch,
      onSome: (reason) =>
        Effect.succeed(
          HttpServerResponse.text(reason, {
            status: FORBIDDEN,
            headers: { "cache-control": "no-store" },
          }),
        ),
    });
  });

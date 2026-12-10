import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import {
  discoveryRequest,
  dynamicClientRegistrationRequest,
  processDiscoveryResponse,
  processDynamicClientRegistrationResponse,
  processResourceDiscoveryResponse,
  resourceDiscoveryRequest,
} from "oauth4webapi";
import type { AuthorizationServer, Client } from "oauth4webapi";

import { failed, failedWith } from "#/access-oauth/access-oauth-failed.ts";
import type { AccessOAuthFailed } from "#/access-oauth/access-oauth-failed.ts";
import { readSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import { targetOf } from "#/oauth-target/index.ts";
import type { OAuthTargetId } from "#/oauth-target/index.ts";

/** @hime5 repositories.access-oauth-server.broker-origin */
export const BROKER_ORIGIN = "https://credentials.masseater.dev";

/** @hime5 repositories.access-oauth-server.login-path */
export const LOGIN_PATH = "/access-oauth/login";

/** @hime5 repositories.access-oauth-server.callback-path */
export const CALLBACK_PATH = "/access-oauth/callback";

/** @hime5 repositories.access-oauth-server.callback-url */
export const CALLBACK_URL = `${BROKER_ORIGIN}${CALLBACK_PATH}`;

/** @hime5 repositories.access-oauth-server.client-name */
const CLIENT_NAME = "masseater.dev credential broker";

/** @hime5 repositories.access-oauth-server.connection */
export type Connection = Readonly<{ server: AuthorizationServer; client: Client }>;

/** @hime5 repositories.access-oauth-server.site-context */
export type SiteContext = Readonly<{ env: AppStoreEnv; site: OAuthTargetId }>;

/** @hime5 repositories.access-oauth-server.registered-client */
const RegisteredClient = Schema.fromJsonString(Schema.Struct({ clientId: Schema.String }));

export const resourceOf = (site: OAuthTargetId): string => targetOf(site).resource;

export const loginUrlOf = (site: OAuthTargetId): string =>
  `${BROKER_ORIGIN}${LOGIN_PATH}?${new URLSearchParams({ site }).toString()}`;

const clientKey = (issuer: string): string => `access_oauth_client:${issuer}`;

export const promised = <Value>(
  run: () => Promise<Value>,
): Effect.Effect<Value, AccessOAuthFailed> => Effect.tryPromise({ try: run, catch: failed });

const exchanged = <Value>(
  request: () => Promise<Response>,
  process: (response: Response) => Promise<Value>,
): Effect.Effect<Value, AccessOAuthFailed> =>
  promised(request).pipe(Effect.flatMap((response) => promised(() => process(response))));

const issuerOf = (site: OAuthTargetId): Effect.Effect<URL, AccessOAuthFailed> => {
  const resource = new URL(resourceOf(site));
  return exchanged(
    () => resourceDiscoveryRequest(resource),
    (response) => processResourceDiscoveryResponse(resource, response),
  ).pipe(
    Effect.flatMap((metadata) =>
      pipe(
        Option.fromNullishOr(metadata.authorization_servers),
        Option.flatMap(Arr.head),
        Effect.fromOption,
        Effect.mapError(() => failedWith(`${site} names no authorization server`)),
      ),
    ),
    Effect.map((issuer) => new URL(issuer)),
    Effect.filterOrFail(
      (issuer) => issuer.origin === targetOf(site).issuer,
      (issuer) => failedWith(`${site} names an unexpected authorization server ${issuer.origin}`),
    ),
  );
};

const discover = (site: OAuthTargetId): Effect.Effect<AuthorizationServer, AccessOAuthFailed> =>
  issuerOf(site).pipe(
    Effect.flatMap((issuer) =>
      exchanged(
        () => discoveryRequest(issuer, { algorithm: "oauth2" }),
        (response) => processDiscoveryResponse(issuer, response),
      ),
    ),
  );

const publicClient = (clientId: string): Client => ({
  client_id: clientId,
  token_endpoint_auth_method: "none",
});

const registered = (
  env: AppStoreEnv,
  issuer: string,
): Effect.Effect<Option.Option<string>, AccessOAuthFailed> =>
  readSealed({ env, name: clientKey(issuer) }).pipe(
    Effect.mapError(failed),
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (json) =>
          Schema.decodeEffect(RegisteredClient)(json).pipe(
            Effect.mapBoth({
              onFailure: failed,
              onSuccess: ({ clientId }) => Option.some(clientId),
            }),
          ),
      }),
    ),
  );

const remember = (
  env: AppStoreEnv,
  issuer: string,
  clientId: string,
): Effect.Effect<void, AccessOAuthFailed> =>
  Schema.encodeEffect(RegisteredClient)({ clientId }).pipe(
    Effect.mapError(failed),
    Effect.flatMap((plaintext) =>
      writeSealed({ env, name: clientKey(issuer), plaintext }).pipe(Effect.mapError(failed)),
    ),
    Effect.andThen(Effect.logInfo("access_oauth.client_registered")),
    Effect.annotateLogs({ issuer }),
  );

/** @hime5 repositories.access-oauth-server.registration */
const registration = {
  client_name: CLIENT_NAME,
  redirect_uris: [CALLBACK_URL],
  grant_types: ["authorization_code", "refresh_token"],
  response_types: ["code"],
  token_endpoint_auth_method: "none",
};

export const connect = ({ env, site }: SiteContext): Effect.Effect<Connection, AccessOAuthFailed> =>
  Effect.gen(function* connectTo() {
    const server = yield* discover(site);
    const known = yield* registered(env, server.issuer);
    if (Option.isSome(known)) {
      return { server, client: publicClient(known.value) };
    }
    const created = yield* exchanged(
      () => dynamicClientRegistrationRequest(server, registration),
      processDynamicClientRegistrationResponse,
    );
    yield* remember(env, server.issuer, created.client_id);
    return { server, client: publicClient(created.client_id) };
  });

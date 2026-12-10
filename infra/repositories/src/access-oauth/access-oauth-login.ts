import {
  Array as Arr,
  Clock,
  Effect,
  Option,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";
import {
  authorizationCodeGrantRequest,
  calculatePKCECodeChallenge,
  generateRandomCodeVerifier,
  generateRandomState,
  None as noClientAuthentication,
  processAuthorizationCodeResponse,
  validateAuthResponse,
} from "oauth4webapi";

import { failed, failedWith } from "#/access-oauth/access-oauth-failed.ts";
import type { AccessOAuthFailed } from "#/access-oauth/access-oauth-failed.ts";
import { grantFrom, saveGrant } from "#/access-oauth/access-oauth-grant.ts";
import { deleteRows, readRow, takeRow, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import type { RouteInput } from "#/credential/index.ts";
import { OAUTH_TARGET_IDS, targetOf } from "#/oauth-target/index.ts";
import type { OAuthTargetId } from "#/oauth-target/index.ts";
import { unseal } from "#/sealed-value.ts";

import {
  CALLBACK_PATH,
  CALLBACK_URL,
  LOGIN_PATH,
  connect,
  loginUrlOf,
  promised,
  resourceOf,
} from "./access-oauth-server.ts";

/** @hime5 repositories.access-oauth-login.pending-lifetime-ms */
const PENDING_LIFETIME_MS = 3_600_000;

/** @hime5 repositories.access-oauth-login.no-state */
const NO_STATE = "";

/** @hime5 repositories.access-oauth-login.pending-prefix */
const PENDING_PREFIX = "access_oauth_state:";

/** @hime5 repositories.access-oauth-login.timestamp-digits */
const TIMESTAMP_DIGITS = 15;

/** @hime5 repositories.access-oauth-login.bad-request */
const BAD_REQUEST = 400;

/** @hime5 repositories.access-oauth-login.found */
const FOUND = 302;

export const Site = Schema.Literals(OAUTH_TARGET_IDS);

/** @hime5 repositories.access-oauth-login.pending */
const Pending = Schema.Struct({ site: Site, verifier: Schema.String, createdAt: Schema.Finite });

/** @hime5 repositories.access-oauth-login.pending-json */
const PendingJson = Schema.fromJsonString(Pending);

type PendingLogin = typeof Pending.Type;

const pendingKey = (state: string): string => `${PENDING_PREFIX}${state}`;

const sortable = (millis: number): string => Str.padStart(TIMESTAMP_DIGITS, "0")(String(millis));

const stateAt = (createdAt: number): string => `${sortable(createdAt)}.${generateRandomState()}`;

const siteOf = (request: Request): Effect.Effect<PendingLogin["site"], AccessOAuthFailed> =>
  Schema.decodeUnknownEffect(Site)(new URL(request.url).searchParams.get("site")).pipe(
    Effect.mapError(() => failedWith("site is not one of the OAuth targets")),
  );

/** @hime5 repositories.access-oauth-login.authorization-request */
type AuthorizationRequest = Readonly<{
  site: OAuthTargetId;
  authorizationEndpoint: string | undefined;
  fields: Readonly<Record<string, string>>;
}>;

const authorizationUrl = ({
  site,
  authorizationEndpoint,
  fields,
}: AuthorizationRequest): Effect.Effect<string, AccessOAuthFailed> =>
  pipe(
    Option.fromNullishOr(authorizationEndpoint),
    Effect.fromOption,
    Effect.mapBoth({
      onFailure: () => failedWith("the authorization server has no authorization endpoint"),
      onSuccess: (endpoint) => new URL(endpoint),
    }),
    Effect.filterOrFail(
      (endpoint) => endpoint.origin === targetOf(site).issuer,
      (endpoint) => failedWith(`unexpected authorization endpoint ${endpoint.origin}`),
    ),
    Effect.map(
      (endpoint) =>
        `${targetOf(site).issuer}${endpoint.pathname}?${new URLSearchParams(Rec.toEntries(fields)).toString()}`,
    ),
  );

const remember = (
  env: AppStoreEnv,
  state: string,
  pending: PendingLogin,
): Effect.Effect<void, AccessOAuthFailed> =>
  Schema.encodeEffect(PendingJson)(pending).pipe(
    Effect.flatMap((plaintext) => writeSealed({ env, name: pendingKey(state), plaintext })),
    Effect.mapError(failed),
  );

const login = ({ request, env }: RouteInput): Effect.Effect<Response, AccessOAuthFailed> =>
  Effect.gen(function* startLogin() {
    const site = yield* siteOf(request);
    const connection = yield* connect({ env, site });
    const createdAt = yield* Clock.currentTimeMillis;
    const state = stateAt(createdAt);
    const verifier = generateRandomCodeVerifier();
    const challenge = yield* promised(() => calculatePKCECodeChallenge(verifier));
    yield* remember(env, state, { site, verifier, createdAt });
    const url = yield* authorizationUrl({
      site,
      authorizationEndpoint: connection.server.authorization_endpoint,
      fields: {
        client_id: connection.client.client_id,
        redirect_uri: CALLBACK_URL,
        response_type: "code",
        state,
        code_challenge: challenge,
        code_challenge_method: "S256",
        resource: resourceOf(site),
        ...Option.match(targetOf(site).scope, {
          onNone: () => ({}),
          onSome: (scope) => ({ scope }),
        }),
      },
    });
    return new Response("", { status: FOUND, headers: { location: url } });
  });

const openPending = (
  env: AppStoreEnv,
  state: string,
  stored: string,
): Effect.Effect<PendingLogin, AccessOAuthFailed> =>
  unseal({ key: env.SEAL_KEY, name: pendingKey(state), stored }).pipe(
    Effect.flatMap(({ plaintext }) => Schema.decodeEffect(PendingJson)(plaintext)),
    Effect.mapError(failed),
  );

const takePending = (
  env: AppStoreEnv,
  state: string,
): Effect.Effect<PendingLogin, AccessOAuthFailed> =>
  Effect.gen(function* take() {
    const name = pendingKey(state);
    const stored = yield* readRow({ env, name }).pipe(
      Effect.flatMap(Effect.fromOption),
      Effect.mapError(() => failedWith("the login state is unknown or already used")),
    );
    const pending = yield* openPending(env, state, stored);
    const taken = yield* takeRow({ env, name, expected: stored });
    const now = yield* Clock.currentTimeMillis;
    if (!taken || now - pending.createdAt > PENDING_LIFETIME_MS) {
      return yield* failedWith("the login state was used or expired");
    }
    return pending;
  });

/** @hime5 repositories.access-oauth-login.taken-login */
type TakenLogin = Readonly<{
  env: AppStoreEnv;
  callbackUrl: string;
  state: string;
  pending: PendingLogin;
}>;

const exchange = ({
  env,
  callbackUrl,
  state,
  pending,
}: TakenLogin): Effect.Effect<
  Awaited<ReturnType<typeof processAuthorizationCodeResponse>>,
  AccessOAuthFailed
> =>
  connect({ env, site: pending.site }).pipe(
    Effect.flatMap(({ server, client }) =>
      Effect.try({
        try: () => validateAuthResponse(server, client, new URL(callbackUrl), state),
        catch: failed,
      }).pipe(
        Effect.flatMap((parameters) =>
          promised(() =>
            authorizationCodeGrantRequest(
              server,
              client,
              noClientAuthentication(),
              parameters,
              CALLBACK_URL,
              pending.verifier,
              {
                additionalParameters: { resource: resourceOf(pending.site) },
              },
            ),
          ),
        ),
        Effect.flatMap((response) =>
          promised(() => processAuthorizationCodeResponse(server, client, response)),
        ),
      ),
    ),
  );

const callback = ({ request, env }: RouteInput): Effect.Effect<Response, AccessOAuthFailed> =>
  Effect.gen(function* finishLogin() {
    const callbackUrl = request.url;
    const state = new URL(callbackUrl).searchParams.get("state") ?? NO_STATE;
    const pending = yield* takePending(env, state);
    const tokens = yield* exchange({ env, callbackUrl, state, pending });
    const grant = yield* grantFrom({ tokens, previous: Option.none() });
    yield* saveGrant({ env, site: pending.site, expected: Option.none(), grant });
    yield* Effect.logInfo("access_oauth.granted").pipe(Effect.annotateLogs({ site: pending.site }));
    return new Response(`${pending.site} に接続しました`, {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  });

/** @hime5 repositories.access-oauth-login.login-urls */
const LOGIN_URLS = pipe(
  OAUTH_TARGET_IDS,
  Arr.map((site) => loginUrlOf(site)),
);

const rejection = (): Response =>
  new Response(Arr.join(["ログインに失敗しました", "最初からやり直す:", ...LOGIN_URLS], "\n"), {
    status: BAD_REQUEST,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });

const rejected = ({ message }: Readonly<{ message: string }>): Effect.Effect<Response> =>
  Effect.logWarning("access_oauth.rejected").pipe(
    Effect.annotateLogs({ reason: message }),
    Effect.as(rejection()),
  );

export const sweepPendingLogins = (env: AppStoreEnv): Effect.Effect<void> =>
  Clock.currentTimeMillis.pipe(
    Effect.flatMap((now) =>
      deleteRows({
        env,
        from: PENDING_PREFIX,
        to: pendingKey(sortable(now - PENDING_LIFETIME_MS)),
      }),
    ),
  );

/** @hime5 repositories.access-oauth-login.handlers */
const HANDLERS: Readonly<
  Record<string, (input: RouteInput) => Effect.Effect<Response, AccessOAuthFailed>>
> = {
  [`GET ${LOGIN_PATH}`]: login,
  [`GET ${CALLBACK_PATH}`]: callback,
};

export const accessOAuthRoute = (input: RouteInput): Option.Option<Effect.Effect<Response>> =>
  pipe(
    Option.fromNullishOr(
      HANDLERS[`${input.request.method} ${new URL(input.request.url).pathname}`],
    ),
    Option.map((handle) => handle(input).pipe(Effect.catchTag("AccessOAuthFailed", rejected))),
  );

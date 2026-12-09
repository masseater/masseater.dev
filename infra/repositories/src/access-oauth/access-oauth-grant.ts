import { Clock, Effect, Option, Schema, pipe } from "effect";
import type { TokenEndpointResponse } from "oauth4webapi";

import { readRow, swapSealed, writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";
import type { OAuthTargetId } from "#/oauth-target/index.ts";
import { unseal } from "#/sealed-value.ts";

import { failed, failedWith } from "./access-oauth-failed.ts";
import type { AccessOAuthFailed } from "./access-oauth-failed.ts";

/** @hime5 repositories.access-oauth-grant.milliseconds */
const MILLISECONDS = 1000;

/** @hime5 repositories.access-oauth-grant.no-lifetime */
const NO_LIFETIME = 0;

/** @hime5 repositories.access-oauth-grant.grant */
const Grant = Schema.Struct({
  accessToken: Schema.String,
  refreshToken: Schema.String,
  expiresAt: Schema.Finite,
});

/** @hime5 repositories.access-oauth-grant.grant-json */
const GrantJson = Schema.fromJsonString(Grant);

export type AccessGrant = typeof Grant.Type;

/** @hime5 repositories.access-oauth-grant.stored-grant */
export type StoredGrant = Readonly<{ stored: string; grant: AccessGrant }>;

/** @hime5 repositories.access-oauth-grant.grant-swap */
export type GrantSwap = Readonly<{
  env: AppStoreEnv;
  site: OAuthTargetId;
  expected: Option.Option<string>;
  grant: AccessGrant;
}>;

export const grantKey = (site: OAuthTargetId): string => `access_oauth_grant:${site}`;

/** @hime5 repositories.access-oauth-grant.issued-tokens */
export type IssuedTokens = Readonly<{
  tokens: Readonly<Pick<TokenEndpointResponse, "access_token" | "refresh_token" | "expires_in">>;
  previous: Option.Option<string>;
}>;

export const grantFrom = ({
  tokens,
  previous,
}: IssuedTokens): Effect.Effect<AccessGrant, AccessOAuthFailed> =>
  Effect.gen(function* toGrant() {
    const refreshToken = yield* pipe(
      Option.fromNullishOr(tokens.refresh_token),
      Option.orElse(() => previous),
      Effect.fromOption,
      Effect.mapError(() => failedWith("the authorization server returned no refresh token")),
    );
    const now = yield* Clock.currentTimeMillis;
    const lifetime = tokens.expires_in ?? NO_LIFETIME;
    return {
      accessToken: tokens.access_token,
      refreshToken,
      expiresAt: now + lifetime * MILLISECONDS,
    };
  });

export const readGrant = ({
  env,
  site,
}: Readonly<{ env: AppStoreEnv; site: OAuthTargetId }>): Effect.Effect<
  Option.Option<StoredGrant>,
  AccessOAuthFailed
> =>
  readRow({ env, name: grantKey(site) }).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeedNone,
        onSome: (stored) =>
          unseal({ key: env.SEAL_KEY, name: grantKey(site), stored }).pipe(
            Effect.flatMap(({ plaintext }) => Schema.decodeEffect(GrantJson)(plaintext)),
            Effect.mapBoth({
              onFailure: failed,
              onSuccess: (grant) => Option.some({ stored, grant }),
            }),
          ),
      }),
    ),
  );

export const saveGrant = ({
  env,
  site,
  expected,
  grant,
}: GrantSwap): Effect.Effect<boolean, AccessOAuthFailed> =>
  Schema.encodeEffect(GrantJson)(grant).pipe(
    Effect.flatMap((plaintext) =>
      Option.match(expected, {
        onNone: () => writeSealed({ env, name: grantKey(site), plaintext }).pipe(Effect.as(true)),
        onSome: () => swapSealed({ env, name: grantKey(site), expected, plaintext }),
      }),
    ),
    Effect.mapError(failed),
  );

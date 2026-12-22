import { Array as Arr, Option, pipe } from "effect";

import { ACCESS_SITES, ACCESS_TEAM_ORIGIN, OAUTH_SITE } from "#/config/index.ts";

/** @hime5 repositories.oauth-targets.twilog-accounts */
export const TWILOG_ACCOUNTS = ["r_masseater", "u1_mas"] as const;

export const twilogAccounts = (): typeof TWILOG_ACCOUNTS => TWILOG_ACCOUNTS;

/** @hime5 repositories.oauth-targets.twilog-origin */
const TWILOG_ORIGIN = "https://twilog-mcp.togetter.dev";

/** @hime5 repositories.oauth-targets.twilog-scope */
const TWILOG_SCOPE = "twilog.read offline_access";

export type TwilogAccount = (typeof TWILOG_ACCOUNTS)[number];

/** @hime5 repositories.oauth-targets.twilog-target */
export type TwilogTarget = `twilog/${TwilogAccount}`;

/** @hime5 repositories.oauth-targets.o-auth-target */
export type OAuthTarget = Readonly<{
  resource: string;
  issuer: string;
  scope: Option.Option<string>;
}>;

export const twilogTarget = (account: TwilogAccount): TwilogTarget => `twilog/${account}`;

export const OAUTH_TARGET_IDS = [
  ...ACCESS_SITES,
  OAUTH_SITE.twilogR_masseater,
  OAUTH_SITE.twilogU1_mas,
] as const;

export type OAuthTargetId = (typeof OAUTH_TARGET_IDS)[number];

const isTwilog = (id: OAuthTargetId): id is TwilogTarget =>
  pipe(TWILOG_ACCOUNTS, Arr.map(twilogTarget), Arr.contains(id));

export const targetOf = (id: OAuthTargetId): OAuthTarget => {
  if (isTwilog(id)) {
    return {
      resource: `${TWILOG_ORIGIN}/mcp`,
      issuer: TWILOG_ORIGIN,
      scope: Option.some(TWILOG_SCOPE),
    };
  }
  return { resource: `https://${id}`, issuer: ACCESS_TEAM_ORIGIN, scope: Option.none() };
};

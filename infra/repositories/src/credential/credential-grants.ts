import { PERMISSION_GROUPS } from "@alchemy.run/cloudflare/ApiToken";
import type { PermissionGroupName } from "@alchemy.run/cloudflare/ApiToken";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";

/** @hime5 repositories.credential-grants.grant */
type Grant = Readonly<{
  account: readonly PermissionGroupName[];
  zone: readonly PermissionGroupName[];
}>;

/** @hime5 repositories.credential-grants.deploy */
const DEPLOY: Grant = {
  account: [
    "Account Settings Read",
    "Account Settings Write",
    "Workers Scripts Write",
    "Workers Containers Write",
    "Workers KV Storage Write",
    "Workers R2 Storage Write",
    "Workers Observability Write",
    "Workers AI Read",
    "D1 Write",
    "Queues Write",
    "Vectorize Write",
    "Secrets Store Write",
  ],
  zone: ["Zone Read", "DNS Write", "Workers Routes Write"],
};

const extend = (extra: Partial<Grant>): Grant => ({
  account: [...DEPLOY.account, ...(extra.account ?? [])],
  zone: [...DEPLOY.zone, ...(extra.zone ?? [])],
});

/** @hime5 repositories.credential-grants.exposure */
const EXPOSURE: Grant = {
  account: [
    "Access: Apps and Policies Read",
    "MCP Portals Read",
    "Workers Scripts Read",
    "Workers R2 Storage Read",
    "Pages Read",
  ],
  zone: ["Zone Read", "DNS Read", "Workers Routes Read"],
};

/** @hime5 repositories.credential-grants.profiles */
const PROFILES = {
  deploy: DEPLOY,
  transforms: extend({
    account: [
      "AI Gateway Write",
      "Billing Write",
      "Notifications Write",
      "Access: Apps and Policies Write",
    ],
    zone: ["Zone Transform Rules Write", "Cache Settings Write", "Dynamic URL Redirects Write"],
  }),
  access: extend({
    account: [
      "Access: Apps and Policies Write",
      "Access: Service Tokens Write",
      "MCP Portals Write",
    ],
  }),
  gateway: extend({ account: ["AI Gateway Write"] }),
  exposure: EXPOSURE,
} as const satisfies Readonly<Record<string, Grant>>;

/** @hime5 repositories.credential-grants.repository-ids */
const REPOSITORY_IDS = {
  "ai-produced": "1403877758",
  aredoko: "1432805145",
  "awesome-effect-ts-libraries": "1492112809",
  ecosystems: "1473813525",
  fushi: "1481570975",
  "geigeki-kaiiki": "1443911830",
  konomi: "1443059710",
  "lint-kit": "1413881435",
  "masseater.dev": "1411948414",
  mirucord: "1411929170",
  msa: "1420519505",
  shirushi: "1481248166",
  yakusu: "1481248295",
  yogoto: "1481248095",
  yohaku: "1481248224",
  zenn: "1486260922",
} as const;

type GrantedRepository = keyof typeof REPOSITORY_IDS;

const grantKeyOf = (repository: GrantedRepository, environment?: string): string =>
  pipe(
    Option.fromNullishOr(environment),
    Option.match({
      onNone: () => REPOSITORY_IDS[repository],
      onSome: (name) => `${REPOSITORY_IDS[repository]}/${name}`,
    }),
  );

/** @hime5 repositories.credential-grants.exposure-grant-key */
export const EXPOSURE_GRANT_KEY = grantKeyOf("masseater.dev", "exposure");

/** @hime5 repositories.credential-grants.credential-grants */
const CREDENTIAL_GRANTS: Readonly<Record<string, keyof typeof PROFILES>> = {
  "1403864815": "access",
  [grantKeyOf("ai-produced")]: "deploy",
  [grantKeyOf("geigeki-kaiiki")]: "deploy",
  [grantKeyOf("konomi")]: "deploy",
  "1478157433": "deploy",
  [grantKeyOf("masseater.dev")]: "deploy",
  [EXPOSURE_GRANT_KEY]: "exposure",
  [grantKeyOf("masseater.dev", "zone")]: "transforms",
  [grantKeyOf("masseater.dev", "mcp-portal")]: "access",
  [grantKeyOf("masseater.dev", "production")]: "access",
  [grantKeyOf("masseater.dev", "task")]: "gateway",
  [grantKeyOf("ecosystems")]: "deploy",
  [grantKeyOf("mirucord")]: "deploy",
  [grantKeyOf("msa")]: "deploy",
  [grantKeyOf("yohaku", "production")]: "access",
};

/** @hime5 github-permission-level */
export const PERMISSION_LEVELS = ["read", "write"] as const;

export type PermissionLevel = (typeof PERMISSION_LEVELS)[number];

/** @hime5 repositories.credential-grants.github-app-permissions */
export const GITHUB_APP_PERMISSIONS = {
  actions: "write",
  actions_variables: "write",
  administration: "write",
  checks: "write",
  contents: "write",
  deployments: "write",
  environments: "write",
  issues: "write",
  metadata: "read",
  pages: "write",
  pull_requests: "write",
  secrets: "write",
  statuses: "write",
  workflows: "write",
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.agent-permissions */
export const AGENT_PERMISSIONS = {
  read: {
    actions: "read",
    actions_variables: "read",
    administration: "read",
    checks: "read",
    contents: "read",
    deployments: "read",
    environments: "read",
    issues: "read",
    metadata: "read",
    pages: "read",
    pull_requests: "read",
    statuses: "read",
  },
  write: GITHUB_APP_PERMISSIONS,
} as const satisfies Readonly<Record<PermissionLevel, Readonly<Record<string, PermissionLevel>>>>;

/** @hime5 repositories.credential-grants.git-hub-grant */
export type GitHubGrant = Readonly<{
  permissions: Readonly<Record<string, string>>;
  repositories?: readonly string[];
}>;

/** @hime5 repositories.credential-grants.release-repositories */
const RELEASE_REPOSITORIES: readonly GrantedRepository[] = [
  "aredoko",
  "awesome-effect-ts-libraries",
  "lint-kit",
  "fushi",
  "shirushi",
  "yakusu",
  "yogoto",
  "yohaku",
];

const releaseGrant = (repository: GrantedRepository): readonly [string, GitHubGrant] => [
  grantKeyOf(repository),
  {
    permissions: { contents: "write", pull_requests: "write", metadata: "read" },
    repositories: [repository],
  },
];

export const [, MASSEATER_DEV_GITHUB_GRANT] = releaseGrant("masseater.dev");

/** @hime5 repositories.credential-grants.github-grants */
const GITHUB_GRANTS: Readonly<Record<string, GitHubGrant>> = {
  [EXPOSURE_GRANT_KEY]: { permissions: { metadata: "read" } },
  [grantKeyOf("masseater.dev", "github")]: {
    permissions: {
      actions: "read",
      administration: "write",
      contents: "write",
      pull_requests: "write",
      secrets: "write",
      actions_variables: "write",
      environments: "write",
      metadata: "read",
    },
  },
  [grantKeyOf("masseater.dev", "private-names")]: { permissions: { metadata: "read" } },
  [grantKeyOf("zenn")]: { permissions: { metadata: "read" }, repositories: ["zenn"] },
  ...Rec.fromEntries(pipe(RELEASE_REPOSITORIES, Arr.map(releaseGrant))),
};

/** @hime5 repositories.credential-grants.bot-permissions */
const BOT_PERMISSIONS = {
  contents: "write",
  pull_requests: "write",
  metadata: "read",
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.merge-queue-permissions */
const MERGE_QUEUE_PERMISSIONS = {
  ...BOT_PERMISSIONS,
  workflows: "write",
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.release-tag-permissions */
const RELEASE_TAG_PERMISSIONS = {
  contents: "write",
  workflows: "write",
  metadata: "read",
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.workflow-github-grants */
export const WORKFLOW_GITHUB_GRANTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "autofix.yml": BOT_PERMISSIONS,
  "publish.yml": RELEASE_TAG_PERMISSIONS,
  "release.yml": BOT_PERMISSIONS,
  "update-branches.yml": MERGE_QUEUE_PERMISSIONS,
};

/** @hime5 repositories.credential-grants.npm-grants */
const NPM_GRANTS: readonly string[] = [grantKeyOf("masseater.dev", "npm")];

/** @hime5 repositories.credential-grants.atproto-grants */
const ATPROTO_GRANTS: readonly string[] = [grantKeyOf("masseater.dev", "bootstrap")];

/** @hime5 repositories.credential-grants.hub-secret-grants */
const HUB_SECRET_GRANTS = {
  DISCORD_BOT_TOKEN: [grantKeyOf("mirucord")],
  DISCORD_CLIENT_SECRET: [grantKeyOf("mirucord")],
  FLY_API_TOKEN: [grantKeyOf("mirucord")],
  OWNER_EMAIL: [grantKeyOf("masseater.dev", "zone")],
  PLOVER_PROBE_SECRET: [grantKeyOf("masseater.dev")],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type HubSecretName = keyof typeof HUB_SECRET_GRANTS;

/** @hime5 repositories.credential-grants.hub-secret-names */
export const HUB_SECRET_NAMES = Rec.keys(HUB_SECRET_GRANTS);

/** @hime5 repositories.credential-grants.hub-secrets */
export const HUB_SECRETS: Readonly<Record<HubSecretName, HubSecretName>> = pipe(
  HUB_SECRET_GRANTS,
  Rec.map((_keys, name) => name),
);

/** @hime5 repositories.credential-grants.account-scope */
const ACCOUNT_SCOPE = "com.cloudflare.api.account";

/** @hime5 repositories.credential-grants.zone-scope */
const ZONE_SCOPE = "com.cloudflare.api.account.zone";

/** @hime5 repositories.credential-grants.policy */
export type Policy = Readonly<{
  effect: "allow";
  permissionGroups: readonly Readonly<{ id: string }>[];
  resources: Readonly<Record<string, "*">>;
}>;

const groupId = (scope: string, name: PermissionGroupName): Readonly<{ id: string }> =>
  pipe(
    PERMISSION_GROUPS,
    Arr.findFirst((group) => group.name === name && Arr.contains(group.scopes, scope)),

    Option.map(({ id }) => ({ id })),
    Option.getOrThrowWith(() => new Error(`No ${scope} permission group named ${name}`)),
  );

const policy = (
  scope: string,
  resource: string,
  names: readonly PermissionGroupName[],
): Policy => ({
  effect: "allow",
  permissionGroups: pipe(
    names,
    Arr.map((name) => groupId(scope, name)),
  ),
  resources: { [resource]: "*" },
});

/** @hime5 repositories.credential-grants.grants */
export type Grants = Readonly<{
  profiles: Readonly<Record<string, readonly Policy[]>>;
  repositories: Readonly<Record<string, string>>;
  github: Readonly<Record<string, GitHubGrant>>;
  npm: readonly string[];
  atproto: readonly string[];
  secrets: Readonly<Record<HubSecretName, readonly string[]>>;
}>;

export const grantPolicies = ({
  accountId,
  zoneId,
}: Readonly<{ accountId: string; zoneId: string }>): Grants => ({
  profiles: pipe(
    PROFILES,
    Rec.map((grant: Grant) =>
      pipe(
        [
          policy(ACCOUNT_SCOPE, `${ACCOUNT_SCOPE}.${accountId}`, grant.account),
          policy(ZONE_SCOPE, `${ZONE_SCOPE}.${zoneId}`, grant.zone),
        ],
        Arr.filter(({ permissionGroups }) => Arr.isReadonlyArrayNonEmpty(permissionGroups)),
      ),
    ),
  ),
  repositories: CREDENTIAL_GRANTS,
  github: GITHUB_GRANTS,
  npm: NPM_GRANTS,
  atproto: ATPROTO_GRANTS,
  secrets: HUB_SECRET_GRANTS,
});

/** @hime5 repositories.credential-grants.grant-bindings */
export type GrantBindings = Readonly<{
  GRANT_PROFILES: Grants["profiles"];
  GRANTS: Omit<Grants, "profiles">;
}>;

export const grantBindings = (
  ids: Readonly<{ accountId: string; zoneId: string }>,
): GrantBindings => {
  const { profiles, ...grants } = grantPolicies(ids);
  return { GRANT_PROFILES: profiles, GRANTS: grants };
};

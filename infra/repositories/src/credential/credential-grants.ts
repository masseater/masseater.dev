import { PERMISSION_GROUPS } from "@alchemy.run/cloudflare/ApiToken";
import type { PermissionGroupName } from "@alchemy.run/cloudflare/ApiToken";
import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { ARCHIVES } from "#/config/index.ts";
import { PERMISSION_LEVEL } from "#/permission-level.ts";
import type { PermissionLevel } from "#/permission-level.ts";

/** @hime5 repositories.credential-grants.grant */
type Grant = Readonly<{
  base?: "deploy";
  account: readonly PermissionGroupName[];
  zone: readonly PermissionGroupName[];
}>;

/** @hime5 repositories.credential-grants.deploy */
const DEPLOY: Grant = {
  account: [
    "Account Settings Read",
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
  base: "deploy",
  account: extra.account ?? [],
  zone: extra.zone ?? [],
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

/** @hime5 repositories.credential-grants.access */
const ACCESS: readonly PermissionGroupName[] = [
  "Access: Apps and Policies Write",
  "Access: Service Tokens Write",
  "MCP Portals Write",
];

/** @hime5 repositories.credential-grants.profiles */
const PROFILES = {
  deploy: DEPLOY,
  transforms: extend({
    account: [
      "Account Settings Write",
      "AI Gateway Write",
      "Billing Write",
      "Notifications Write",
      "Access: Apps and Policies Write",
    ],
    zone: [
      "Zone Transform Rules Write",
      "Cache Settings Write",
      "Dynamic URL Redirects Write",
      "Zone Observability Write",
    ],
  }),
  access: extend({ account: ACCESS }),
  production: extend({ account: [...ACCESS, "Artifacts Write"] }),
  gateway: extend({ account: ["AI Gateway Write"] }),
  traces: extend({ account: ["Account Analytics Read"] }),
  governor: extend({ zone: ["Zone Observability Write"] }),
  exposure: EXPOSURE,
} as const satisfies Readonly<Record<string, Grant>>;

/** @hime5 repositories.credential-grants.repository-ids */
const REPOSITORY_IDS = {
  "agent-plugins": "1416128320",
  pelgorna: "1403877758",
  "awesome-effect-ts-libraries": "1492112809",
  "decision-bench": "1504377893",
  ecosystems: "1473813525",
  "effect-three": "1516031273",
  "fallow-wind": "1506468418",
  fu4: "1504099976",
  fumx: "1504100122",
  h56m: "1504100048",
  hime5: "1504100087",
  kiridashi: "1520697818",
  labs: "1504377752",
  "masseater.dev": "1411948414",
  "med-db": "1504377983",
  mirucord: "1411929170",
  msch: "1504542952",
  mosaic: "1504377851",
  nicovault: "1520697875",
  "ocr-decide": "1504377942",
  orvelka: "1506659292",
  "oxlint-plugin-decision": "1503940227",
  "oxlint-typed-rules": "1503930287",
  plover: "1504377694",
  "pod-rattle": "1504132930",
  portfolio: "1504378052",
  "rpp-kit": "1505448033",
  sashi: "1504377803",
  "schema-bindings": "1514863296",
  "seikin-dance": "1504377643",
  sts2: "1504132690",
  vpa: "1504098898",
  wism: "1504100008",
  y8: "1504099940",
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
  [grantKeyOf("pelgorna")]: "deploy",
  [grantKeyOf("decision-bench")]: "deploy",
  [grantKeyOf("fallow-wind")]: "deploy",
  [grantKeyOf("labs")]: "deploy",
  [grantKeyOf("med-db")]: "deploy",
  [grantKeyOf("mosaic")]: "deploy",
  [grantKeyOf("ocr-decide")]: "deploy",
  [grantKeyOf("rpp-kit")]: "deploy",
  [grantKeyOf("plover")]: "traces",
  [grantKeyOf("portfolio")]: "deploy",
  [grantKeyOf("sashi")]: "deploy",
  [grantKeyOf("seikin-dance")]: "deploy",
  "1478157433": "deploy",
  [grantKeyOf("masseater.dev")]: "deploy",
  [EXPOSURE_GRANT_KEY]: "exposure",
  [grantKeyOf("masseater.dev", "zone")]: "transforms",
  [grantKeyOf("masseater.dev", "mcp-portal")]: "access",
  [grantKeyOf("masseater.dev", "production")]: "production",
  [grantKeyOf("masseater.dev", "task")]: "gateway",
  [grantKeyOf("masseater.dev", "daily")]: "governor",
  [grantKeyOf("mirucord")]: "deploy",
};

/** @hime5 repositories.credential-grants.github-app-permissions */
export const GITHUB_APP_PERMISSIONS = {
  actions: PERMISSION_LEVEL.write,
  actions_variables: PERMISSION_LEVEL.write,
  administration: PERMISSION_LEVEL.write,
  checks: PERMISSION_LEVEL.write,
  contents: PERMISSION_LEVEL.write,
  deployments: PERMISSION_LEVEL.write,
  environments: PERMISSION_LEVEL.write,
  issues: PERMISSION_LEVEL.write,
  metadata: PERMISSION_LEVEL.read,
  pages: PERMISSION_LEVEL.write,
  pull_requests: PERMISSION_LEVEL.write,
  secrets: PERMISSION_LEVEL.write,
  statuses: PERMISSION_LEVEL.write,
  workflows: PERMISSION_LEVEL.write,
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.agent-permissions */
export const AGENT_PERMISSIONS = {
  read: {
    actions: PERMISSION_LEVEL.read,
    actions_variables: PERMISSION_LEVEL.read,
    administration: PERMISSION_LEVEL.read,
    checks: PERMISSION_LEVEL.read,
    contents: PERMISSION_LEVEL.read,
    deployments: PERMISSION_LEVEL.read,
    environments: PERMISSION_LEVEL.read,
    issues: PERMISSION_LEVEL.read,
    metadata: PERMISSION_LEVEL.read,
    pages: PERMISSION_LEVEL.read,
    pull_requests: PERMISSION_LEVEL.read,
    statuses: PERMISSION_LEVEL.read,
  },
  write: GITHUB_APP_PERMISSIONS,
} as const satisfies Readonly<Record<PermissionLevel, Readonly<Record<string, PermissionLevel>>>>;

/** @hime5 repositories.credential-grants.git-hub-grant */
export type GitHubGrant = Readonly<{
  permissions: Readonly<Record<string, string>>;
  repositories?: readonly string[];
}>;

/** @hime5 repositories.credential-grants.masseater-dev-github-grant */
export const MASSEATER_DEV_GITHUB_GRANT: GitHubGrant = {
  permissions: { contents: "write", pull_requests: "write", metadata: "read" },
  repositories: ["masseater.dev"],
};

/** @hime5 repositories.credential-grants.verify-only-repositories */
const VERIFY_ONLY_REPOSITORIES: readonly GrantedRepository[] = [
  "agent-plugins",
  "awesome-effect-ts-libraries",
  "decision-bench",
  "ecosystems",
  "effect-three",
  "fallow-wind",
  "fu4",
  "fumx",
  "h56m",
  "hime5",
  "kiridashi",
  "labs",
  "med-db",
  "mosaic",
  "msch",
  "nicovault",
  "ocr-decide",
  "orvelka",
  "oxlint-plugin-decision",
  "oxlint-typed-rules",
  "plover",
  "pod-rattle",
  "portfolio",
  "rpp-kit",
  "sashi",
  "schema-bindings",
  "seikin-dance",
  "sts2",
  "vpa",
  "wism",
  "y8",
  "zenn",
];

const verifyOnlyGrant = (repository: GrantedRepository): readonly [string, GitHubGrant] => [
  grantKeyOf(repository),
  { permissions: { metadata: "read" }, repositories: [repository] },
];

/** @hime5 repositories.credential-grants.github-grants */
const GITHUB_GRANTS: Readonly<Record<string, GitHubGrant>> = {
  [EXPOSURE_GRANT_KEY]: { permissions: { metadata: "read" } },
  [grantKeyOf("masseater.dev", "github")]: {
    permissions: {
      actions: "read",
      administration: "write",
      contents: "write",
      issues: "write",
      pages: "write",
      pull_requests: "write",
      secrets: "write",
      actions_variables: "write",
      environments: "write",
      metadata: "read",
    },
  },
  [grantKeyOf("masseater.dev", "private-names")]: { permissions: { metadata: "read" } },
  ...Rec.fromEntries(pipe(VERIFY_ONLY_REPOSITORIES, Arr.map(verifyOnlyGrant))),
};

/** @hime5 repositories.credential-grants.bot-permissions */
const BOT_PERMISSIONS = {
  contents: PERMISSION_LEVEL.write,
  pull_requests: PERMISSION_LEVEL.write,
  metadata: PERMISSION_LEVEL.read,
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.merge-queue-permissions */
const MERGE_QUEUE_PERMISSIONS = {
  ...BOT_PERMISSIONS,
  workflows: PERMISSION_LEVEL.write,
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.release-tag-permissions */
const RELEASE_TAG_PERMISSIONS = {
  contents: PERMISSION_LEVEL.write,
  workflows: PERMISSION_LEVEL.write,
  metadata: PERMISSION_LEVEL.read,
} as const satisfies Readonly<Record<string, PermissionLevel>>;

/** @hime5 repositories.credential-grants.workflow-github-grants */
export const WORKFLOW_GITHUB_GRANTS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "publish.yml": RELEASE_TAG_PERMISSIONS,
  "release.yml": BOT_PERMISSIONS,
  "update-branches.yml": MERGE_QUEUE_PERMISSIONS,
};

/** @hime5 repositories.credential-grants.npm-grants */
const NPM_GRANTS: readonly string[] = [grantKeyOf("masseater.dev", "npm")];

/** @hime5 repositories.credential-grants.atproto-grants */
const ATPROTO_GRANTS: readonly string[] = [grantKeyOf("portfolio", "standard-site")];

/** @hime5 repositories.credential-grants.hub-secret-grants */
const HUB_SECRET_GRANTS = {
  DISCORD_BOT_TOKEN: [grantKeyOf("mirucord")],
  DISCORD_CLIENT_SECRET: [grantKeyOf("mirucord")],
  FLY_API_TOKEN: [grantKeyOf("mirucord")],
  OWNER_EMAIL: [grantKeyOf("masseater.dev", "zone")],
  PLOVER_PROBE_SECRET: [grantKeyOf("plover")],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type HubSecretName = keyof typeof HUB_SECRET_GRANTS;

/** @hime5 repositories.credential-grants.hub-secret-names */
export const HUB_SECRET_NAMES = Rec.keys(HUB_SECRET_GRANTS);

/** @hime5 repositories.credential-grants.hub-secrets */
export const HUB_SECRETS: Readonly<Record<HubSecretName, HubSecretName>> = pipe(
  HUB_SECRET_GRANTS,
  Rec.map((_keys, name) => name),
);

/** @hime5 repositories.credential-grants.shared-grants */
const SHARED_GRANTS: Readonly<Record<string, readonly string[]>> = {};

/** @hime5 repositories.credential-grants.account-scope */
const ACCOUNT_SCOPE = "com.cloudflare.api.account";

/** @hime5 repositories.credential-grants.zone-scope */
const ZONE_SCOPE = "com.cloudflare.api.account.zone";

/** @hime5 repositories.credential-grants.policy */
export type Policy = Readonly<{
  effect: "allow";
  permissionGroups: readonly Readonly<{ id: string }>[];
  resources: Readonly<Record<string, string>>;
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
  shared: Readonly<Record<string, readonly string[]>>;
}>;

const repositoryIdOf = (key: string): Option.Option<string> => Arr.head(Str.split("/")(key));

export const archivedGrantKeys = (
  grants: Pick<Grants, "repositories" | "github" | "npm" | "atproto" | "secrets" | "shared">,
  archives: ReadonlySet<number>,
): readonly string[] => {
  const archivedIds = new Set(pipe(Arr.fromIterable(archives), Arr.map(String)));
  return pipe(
    [
      ...Rec.keys(grants.repositories),
      ...Rec.keys(grants.github),
      ...grants.npm,
      ...grants.atproto,
      ...pipe(Rec.values(grants.secrets), Arr.flatten),
      ...Rec.keys(grants.shared),
    ],
    Arr.dedupe,
    Arr.filter((key) => Option.exists(repositoryIdOf(key), (id) => archivedIds.has(id))),
  );
};

const policiesOf =
  ({ accountId, zoneId }: Readonly<{ accountId: string; zoneId: string }>) =>
  (grant: Grant): readonly Policy[] =>
    pipe(
      [
        policy(ACCOUNT_SCOPE, `${ACCOUNT_SCOPE}.${accountId}`, grant.account),
        policy(ZONE_SCOPE, `${ZONE_SCOPE}.${zoneId}`, grant.zone),
      ],
      Arr.filter(({ permissionGroups }) => Arr.isReadonlyArrayNonEmpty(permissionGroups)),
    );

/** @hime5 repositories.credential-grants.stored-profile */
export type StoredProfile = Readonly<{ base?: string; policies: readonly Policy[] }>;

const resourceOf = ({ resources }: Policy): string => Arr.join(Rec.keys(resources), ",");

const groupsFor =
  (extra: readonly Policy[]) =>
  (target: Policy): readonly Policy["permissionGroups"][number][] =>
    pipe(
      extra,
      Arr.filter((own) => resourceOf(own) === resourceOf(target)),
      Arr.flatMap(({ permissionGroups }) => permissionGroups),
    );

const mergePolicies = (base: readonly Policy[], extra: readonly Policy[]): readonly Policy[] => [
  ...pipe(
    base,
    Arr.map((shared) => ({
      ...shared,
      permissionGroups: [...shared.permissionGroups, ...groupsFor(extra)(shared)],
    })),
  ),
  ...pipe(
    extra,
    Arr.filter((own) => !Arr.isReadonlyArrayNonEmpty(groupsFor(base)(own))),
  ),
];

export const expandProfiles = (
  stored: Readonly<Record<string, StoredProfile>>,
): Readonly<Record<string, readonly Policy[]>> =>
  pipe(
    stored,
    Rec.map(({ base, policies }) =>
      pipe(
        Option.fromNullishOr(base),
        Option.flatMap((name) => Rec.get(stored, name)),
        Option.match({
          onNone: () => policies,
          onSome: (shared) => mergePolicies(shared.policies, policies),
        }),
      ),
    ),
  );

const storedProfileOf = (base: string | undefined, policies: readonly Policy[]): StoredProfile =>
  pipe(
    Option.fromNullishOr(base),
    Option.match({ onNone: () => ({ policies }), onSome: (name) => ({ base: name, policies }) }),
  );

const storedProfiles = (
  ids: Readonly<{ accountId: string; zoneId: string }>,
): Readonly<Record<string, StoredProfile>> =>
  pipe(
    PROFILES,
    Rec.map((grant: Grant) => storedProfileOf(grant.base, policiesOf(ids)(grant))),
  );

export const grantPolicies = ({
  accountId,
  zoneId,
  archives = ARCHIVES,
}: Readonly<{
  accountId: string;
  zoneId: string;
  archives?: ReadonlySet<number>;
}>): Grants => {
  const grants: Grants = {
    profiles: expandProfiles(storedProfiles({ accountId, zoneId })),
    repositories: CREDENTIAL_GRANTS,
    github: GITHUB_GRANTS,
    npm: NPM_GRANTS,
    atproto: ATPROTO_GRANTS,
    secrets: HUB_SECRET_GRANTS,
    shared: SHARED_GRANTS,
  };
  const archived = archivedGrantKeys(grants, archives);
  return pipe(
    Option.liftPredicate(grants, () => !Arr.isReadonlyArrayNonEmpty(archived)),
    Option.getOrThrowWith(
      () => new Error(`Archived repositories still have grants: ${Arr.join(archived, ", ")}`),
    ),
  );
};

/** @hime5 repositories.credential-grants.grant-bindings */
export type GrantBindings = Readonly<{
  GRANT_PROFILES: Readonly<Record<string, StoredProfile>>;
  GRANTS: Omit<Grants, "profiles">;
}>;

export const grantBindings = (
  ids: Readonly<{ accountId: string; zoneId: string }>,
): GrantBindings => {
  const { profiles: _profiles, ...grants } = grantPolicies(ids);
  return { GRANT_PROFILES: storedProfiles(ids), GRANTS: grants };
};

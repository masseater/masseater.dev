import { PERMISSION_GROUPS } from "@alchemy.run/cloudflare/ApiToken";
import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { ARCHIVES } from "#/config/index.ts";

import {
  AGENT_PERMISSIONS,
  GITHUB_APP_PERMISSIONS,
  WORKFLOW_GITHUB_GRANTS,
  archivedGrantKeys,
  expandProfiles,
  grantBindings,
  grantPolicies,
} from "./credential-grants.ts";

/** @hime5 repositories.credential-grants.test.cloudflare-id */
const CLOUDFLARE_ID = "0123456789abcdef0123456789abcdef";

/** @hime5 repositories.credential-grants.test.text-binding-limit */
const TEXT_BINDING_LIMIT = 5120;

/** @hime5 repositories.credential-grants.test.account-resource */
const ACCOUNT_RESOURCE = "com.cloudflare.api.account.account";

/** @hime5 repositories.credential-grants.test.scopes */
const SCOPES: readonly string[] = [ACCOUNT_RESOURCE, "com.cloudflare.api.account.zone.zone"];

const resourceKeys = Arr.flatMap(
  ({ resources }: Readonly<{ resources: Readonly<Record<string, string>> }>) => Rec.keys(resources),
);

const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

test("each encoded grants binding stays under the Workers text binding limit", () => {
  const bindings = grantBindings({ accountId: CLOUDFLARE_ID, zoneId: CLOUDFLARE_ID });
  const sizes = pipe(
    bindings,
    Rec.map((value: unknown) =>
      pipe(
        encodeJson(value),
        Option.map((json) => new TextEncoder().encode(json).length),
        Option.getOrThrow,
      ),
    ),
  );

  expect(
    pipe(
      sizes,
      Rec.every((size) => size < TEXT_BINDING_LIMIT),
    ),
  ).toBe(true);
});

/** @hime5 repositories.credential-grants.test.extended-profiles */
const EXTENDED_PROFILES: readonly string[] = [
  "transforms",
  "access",
  "production",
  "gateway",
  "traces",
  "governor",
];

test("broker が binding から戻す権限は、各プロファイルの権限と一致し、deploy を写すプロファイルは deploy の権限をすべて含む", () => {
  const ids = { accountId: CLOUDFLARE_ID, zoneId: CLOUDFLARE_ID };
  const { profiles } = grantPolicies(ids);
  const groupIdsOf = (name: string): readonly string[] =>
    pipe(
      Rec.get(profiles, name),
      Option.getOrThrow,
      Arr.flatMap(({ permissionGroups }) => permissionGroups),
      Arr.map(({ id }) => id),
    );

  expect(expandProfiles(grantBindings(ids).GRANT_PROFILES)).toStrictEqual(profiles);
  expect(
    pipe(
      EXTENDED_PROFILES,
      Arr.flatMap((name) => Arr.difference(groupIdsOf("deploy"), groupIdsOf(name))),
    ),
  ).toStrictEqual([]);
});

test("every grant resolves to account and zone policies with known permission groups", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });
  const policies = pipe(Rec.values(grants.profiles), Arr.flatten);

  expect(
    pipe(
      policies,
      Arr.every(({ permissionGroups }) => Arr.isReadonlyArrayNonEmpty(permissionGroups)),
    ),
  ).toBe(true);
  expect(pipe(resourceKeys(policies), Arr.difference(SCOPES))).toStrictEqual([]);
  expect(Arr.isReadonlyArrayNonEmpty(policies)).toBe(true);
  expect(
    pipe(
      Rec.values(grants.repositories),
      Arr.every((profile) => Rec.has(grants.profiles, profile)),
    ),
  ).toBe(true);
});

/** @hime5 repositories.credential-grants.test.production */
const PRODUCTION = "1411948414/production";

/** @hime5 repositories.credential-grants.test.rule-group-names */
const RULE_GROUP_NAMES: readonly string[] = ["Account Rulesets Write", "Account Rule Lists Write"];

/** @hime5 repositories.credential-grants.test.rule-group-ids */
const RULE_GROUP_IDS = pipe(
  PERMISSION_GROUPS,
  Arr.filter(({ name }) => Arr.contains(RULE_GROUP_NAMES, name)),
  Arr.map(({ id }) => id),
);

test("本番のスタックを当てる環境は access の権限グループに Artifacts の書き込みだけを足して受け取り、ルールセットとリストは書けない", () => {
  const { profiles, repositories } = grantPolicies({ accountId: "account", zoneId: "zone" });
  const groupIdsOf = (name: string): readonly string[] =>
    pipe(
      Rec.get(profiles, name),
      Option.getOrThrow,
      Arr.flatMap(({ permissionGroups }) => permissionGroups),
      Arr.map(({ id }) => id),
    );
  const granted = pipe(Rec.get(repositories, PRODUCTION), Option.getOrThrow, groupIdsOf);
  const added = pipe(
    PERMISSION_GROUPS,
    Arr.filter(({ id }) => Arr.contains(Arr.difference(granted, groupIdsOf("access")), id)),
    Arr.map(({ name }) => name),
  );

  expect(added).toStrictEqual(["Artifacts Write"]);
  expect(Arr.difference(groupIdsOf("access"), granted)).toStrictEqual([]);
  expect(Arr.intersection(granted, RULE_GROUP_IDS)).toStrictEqual([]);
  expect(RULE_GROUP_IDS).toHaveLength(RULE_GROUP_NAMES.length);
});

/** @hime5 repositories.credential-grants.test.zone-environment */
const ZONE_ENVIRONMENT = "1411948414/zone";

/** @hime5 repositories.credential-grants.test.account-settings-write-id */
const ACCOUNT_SETTINGS_WRITE_ID = pipe(
  PERMISSION_GROUPS,
  Arr.findFirst(({ name }) => name === "Account Settings Write"),
  Option.map(({ id }) => id),
  Option.getOrThrow,
);

test("アカウントのメンバーまで足せる Account Settings Write は、ゾーンのスタックを当てる環境だけが受け取る", () => {
  const { profiles, repositories } = grantPolicies({ accountId: "account", zoneId: "zone" });
  const writers = pipe(
    profiles,
    Rec.filter(
      Arr.some(({ permissionGroups }) =>
        pipe(
          permissionGroups,
          Arr.some(({ id }) => id === ACCOUNT_SETTINGS_WRITE_ID),
        ),
      ),
    ),
  );

  expect(
    pipe(
      repositories,
      Rec.filter((profile) => Rec.has(writers, profile)),
      Rec.keys,
    ),
  ).toStrictEqual([ZONE_ENVIRONMENT]);
});

/** @hime5 repositories.credential-grants.test.ecosystems-id */
const ECOSYSTEMS_ID = "1473813525";

/** @hime5 repositories.credential-grants.test.agent-plugins-id */
const AGENT_PLUGINS_ID = "1416128320";

/** @hime5 repositories.credential-grants.test.oxlint-plugin-decision-id */
const OXLINT_PLUGIN_DECISION_ID = "1503940227";

/** @hime5 repositories.credential-grants.test.oxlint-typed-rules-id */
const OXLINT_TYPED_RULES_ID = "1503930287";

/** @hime5 repositories.credential-grants.test.sts2-id */
const STS2_ID = "1504132690";

/** @hime5 repositories.credential-grants.test.pod-rattle-id */
const POD_RATTLE_ID = "1504132930";

/** @hime5 repositories.credential-grants.test.seikin-dance-id */
const SEIKIN_DANCE_ID = "1504377643";

/** @hime5 repositories.credential-grants.test.plover-id */
const PLOVER_ID = "1504377694";

/** @hime5 repositories.credential-grants.test.labs-id */
const LABS_ID = "1504377752";

/** @hime5 repositories.credential-grants.test.sashi-id */
const SASHI_ID = "1504377803";

/** @hime5 repositories.credential-grants.test.mosaic-id */
const MOSAIC_ID = "1504377851";

/** @hime5 repositories.credential-grants.test.decision-bench-id */
const DECISION_BENCH_ID = "1504377893";

/** @hime5 repositories.credential-grants.test.ocr-decide-id */
const OCR_DECIDE_ID = "1504377942";

/** @hime5 repositories.credential-grants.test.med-db-id */
const MED_DB_ID = "1504377983";

/** @hime5 repositories.credential-grants.test.portfolio-id */
const PORTFOLIO_ID = "1504378052";

/** @hime5 repositories.credential-grants.test.rpp-kit-id */
const RPP_KIT_ID = "1505448033";

/** @hime5 repositories.credential-grants.test.fallow-wind-id */
const FALLOW_WIND_ID = "1506468418";

test.each([
  [AGENT_PLUGINS_ID, "agent-plugins"],
  [ECOSYSTEMS_ID, "ecosystems"],
  [OXLINT_PLUGIN_DECISION_ID, "oxlint-plugin-decision"],
  [OXLINT_TYPED_RULES_ID, "oxlint-typed-rules"],
  [STS2_ID, "sts2"],
  [POD_RATTLE_ID, "pod-rattle"],
])(
  "%s（%s）は verify 用の metadata:read だけを自リポジトリ限定で受け取り、Cloudflare や共有キーを持たない",
  (id, name) => {
    const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

    expect(Rec.get(grants.github, id)).toStrictEqual(
      Option.some({ permissions: { metadata: "read" }, repositories: [name] }),
    );
    expect(Rec.has(grants.repositories, id)).toBe(false);
    expect(Rec.has(grants.shared, id)).toBe(false);
    expect(Arr.contains(grants.npm, id)).toBe(false);
    expect(Arr.contains(grants.atproto, id)).toBe(false);
    expect(pipe(Rec.values(grants.secrets), Arr.flatten, Arr.contains(id))).toBe(false);
  },
);

test.each([
  [LABS_ID, "labs", "deploy"],
  [SASHI_ID, "sashi", "deploy"],
  [MOSAIC_ID, "mosaic", "deploy"],
  [DECISION_BENCH_ID, "decision-bench", "deploy"],
  [OCR_DECIDE_ID, "ocr-decide", "deploy"],
  [MED_DB_ID, "med-db", "deploy"],
  [PLOVER_ID, "plover", "traces"],
  [PORTFOLIO_ID, "portfolio", "deploy"],
  [RPP_KIT_ID, "rpp-kit", "deploy"],
  [FALLOW_WIND_ID, "fallow-wind", "deploy"],
  [SEIKIN_DANCE_ID, "seikin-dance", "deploy"],
])(
  "%s（%s）は自リポジトリ限定の metadata:read と %s の Cloudflare 権限だけを受け取り、共有キーを持たない",
  (id, name, profile) => {
    const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

    expect(Rec.get(grants.github, id)).toStrictEqual(
      Option.some({ permissions: { metadata: "read" }, repositories: [name] }),
    );
    expect(Rec.get(grants.repositories, id)).toStrictEqual(Option.some(profile));
    expect(Rec.has(grants.shared, id)).toBe(false);
    expect(Arr.contains(grants.npm, id)).toBe(false);
    expect(Arr.contains(grants.atproto, id)).toBe(false);
  },
);

/** @hime5 repositories.credential-grants.test.msa-id */
const MSA_ID = 1_420_519_505;

/** @hime5 repositories.credential-grants.test.geigeki-kaiiki-id */
const GEIGEKI_KAIIKI_ID = 1_443_911_830;

/** @hime5 repositories.credential-grants.test.lint-kit-id */
const LINT_KIT_ID = 1_413_881_435;

test("アーカイブ済みの msa・geigeki-kaiiki・lint-kit にはどの権限も残っていない", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

  expect(
    archivedGrantKeys(grants, new Set([MSA_ID, GEIGEKI_KAIIKI_ID, LINT_KIT_ID])),
  ).toStrictEqual([]);
});

/** @hime5 repositories.credential-grants.test.aredoko-id */
const AREDOKO_ID = 1_432_805_145;

/** @hime5 repositories.credential-grants.test.zenn-id */
const ZENN_ID = 1_486_260_922;

/** @hime5 repositories.credential-grants.test.masseater-dev-id */
const MASSEATER_DEV_ID = 1_411_948_414;

/** @hime5 repositories.credential-grants.test.awesome-effect-ts-libraries-id */
const AWESOME_EFFECT_TS_LIBRARIES_ID = 1_492_112_809;

test("alchemy.github.ts の ARCHIVES に設定されたリポジトリにはどの権限も残らない", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

  expect(archivedGrantKeys(grants, ARCHIVES)).toStrictEqual([]);
});

test("アーカイブ設定されたリポジトリに CREDENTIAL_GRANTS・RELEASE_REPOSITORIES・GITHUB_GRANTS 等の権限が残っていればエラーで拒否する", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

  expect(archivedGrantKeys(grants, new Set([AREDOKO_ID]))).toStrictEqual([String(AREDOKO_ID)]);
  expect(archivedGrantKeys(grants, new Set([ZENN_ID]))).toStrictEqual([String(ZENN_ID)]);
  expect(
    archivedGrantKeys(
      {
        repositories: {},
        github: {},
        npm: [`${String(MASSEATER_DEV_ID)}/npm`],
        atproto: [`${String(MASSEATER_DEV_ID)}/bootstrap`],
        secrets: {
          DISCORD_BOT_TOKEN: [],
          DISCORD_CLIENT_SECRET: [],
          FLY_API_TOKEN: [],
          OWNER_EMAIL: [`${String(MASSEATER_DEV_ID)}/zone`],
          PLOVER_PROBE_SECRET: [],
        },
        shared: { [String(AWESOME_EFFECT_TS_LIBRARIES_ID)]: ["refresh.yml"] },
      },
      new Set([MASSEATER_DEV_ID, AWESOME_EFFECT_TS_LIBRARIES_ID]),
    ),
  ).toStrictEqual([
    `${String(MASSEATER_DEV_ID)}/npm`,
    `${String(MASSEATER_DEV_ID)}/bootstrap`,
    `${String(MASSEATER_DEV_ID)}/zone`,
    String(AWESOME_EFFECT_TS_LIBRARIES_ID),
  ]);
  expect(() =>
    grantPolicies({ accountId: "account", zoneId: "zone", archives: new Set([AREDOKO_ID]) }),
  ).toThrow(String(AREDOKO_ID));
});

/** @hime5 repositories.credential-grants.test.app-permissions */
const APP_PERMISSIONS: Readonly<Record<string, string>> = GITHUB_APP_PERMISSIONS;

test("every GitHub grant stays within the permissions the GitHub App asks for", () => {
  const { github } = grantPolicies({ accountId: "account", zoneId: "zone" });
  const workflows = WORKFLOW_GITHUB_GRANTS;
  const granted = pipe(
    [
      ...Rec.values(github),
      ...pipe(
        Rec.values(workflows),
        Arr.map((permissions) => ({ permissions })),
      ),
      ...pipe(
        Rec.values(AGENT_PERMISSIONS),
        Arr.map((permissions) => ({ permissions })),
      ),
    ],
    Arr.flatMap(({ permissions }) => Rec.toEntries(permissions)),
  );

  expect(
    pipe(
      granted,
      Arr.every(([name, level]) =>
        pipe(
          Rec.get(APP_PERMISSIONS, name),
          Option.exists((allowed) => allowed === "write" || allowed === level),
        ),
      ),
    ),
  ).toBe(true);
  expect(Arr.isReadonlyArrayNonEmpty(granted)).toBe(true);
});

test("エージェントの write は GitHub App が求める権限をすべて求める", () => {
  expect(AGENT_PERMISSIONS.write).toStrictEqual(GITHUB_APP_PERMISSIONS);
});

/** @hime5 repositories.credential-grants.test.github-deploy */
const GITHUB_DEPLOY = "1411948414/github";

test("masseater.dev の github 環境向けトークンはラベル同期用の issues:write を持つ", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });
  const permission = pipe(
    Rec.get(grants.github, GITHUB_DEPLOY),
    Option.flatMap(({ permissions }) => Rec.get(permissions, "issues")),
  );

  expect(permission).toStrictEqual(Option.some("write"));
});

test("every hub secret is granted only to repositories that also hold a credential grant", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

  expect(
    pipe(
      Rec.values(grants.secrets),
      Arr.flatten,
      Arr.every((key) => Rec.has(grants.repositories, key)),
    ),
  ).toBe(true);
  expect(
    pipe(
      Rec.values(grants.secrets),
      Arr.every((keys) => Arr.isReadonlyArrayNonEmpty(keys)),
    ),
  ).toBe(true);
});

test("shared は一覧を自動で更新するワークフローだけに絞られている", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });

  expect(grants.shared).toStrictEqual({
    [String(AWESOME_EFFECT_TS_LIBRARIES_ID)]: ["refresh.yml"],
  });
});

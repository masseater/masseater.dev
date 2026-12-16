import { PERMISSION_GROUPS } from "@alchemy.run/cloudflare/ApiToken";
import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import {
  AGENT_PERMISSIONS,
  GITHUB_APP_PERMISSIONS,
  WORKFLOW_GITHUB_GRANTS,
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

test("本番のスタックを当てる環境は access の権限グループだけを受け取り、ルールセットとリストは書けない", () => {
  const grants = grantPolicies({ accountId: "account", zoneId: "zone" });
  const granted = pipe(
    Rec.get(grants.repositories, PRODUCTION),
    Option.flatMap((profile) => Rec.get(grants.profiles, profile)),
  );

  expect(granted).toStrictEqual(Rec.get(grants.profiles, "access"));
  expect(Option.isSome(granted)).toBe(true);
  expect(
    pipe(
      Option.getOrThrow(granted),
      Arr.flatMap(({ permissionGroups }) => permissionGroups),
      Arr.map(({ id }) => id),
      Arr.intersection(RULE_GROUP_IDS),
    ),
  ).toStrictEqual([]);
  expect(RULE_GROUP_IDS).toHaveLength(RULE_GROUP_NAMES.length);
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

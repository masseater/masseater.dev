import { Array as Arr, Effect, Option, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { grantPolicies } from "./credential-grants.ts";
import { issueKinds, selectKinds } from "./credential-kinds.ts";
import type { Claims } from "./github-oidc.ts";
import { issueSharedKeys } from "./shared-keys.ts";

/** @hime5 repositories.shared-keys.test.base-claims */
const BASE_CLAIMS: typeof Claims.Type = {
  repository_owner: "masseater",
  repository_owner_id: "62135405",
  repository: "masseater/masseater.dev",
  repository_id: "1411948414",
  event_name: "push",
  ref: "refs/heads/main",
  run_id: "1",
  run_attempt: "1",
  workflow_ref: "masseater/masseater.dev/.github/workflows/verify.yml@refs/heads/main",
};

const optionalEnvironment = (environment?: string): Readonly<{ environment?: string }> =>
  pipe(
    Option.fromNullishOr(environment),
    Option.match({
      onNone: () => ({}),
      onSome: (name) => ({ environment: name }),
    }),
  );

const claimsFor = ({
  repository,
  repositoryId,
  workflow,
  environment,
}: Readonly<{
  repository: string;
  repositoryId: string;
  workflow: string;
  environment?: string;
}>): typeof Claims.Type => ({
  ...BASE_CLAIMS,
  repository: `masseater/${repository}`,
  repository_id: repositoryId,
  workflow_ref: `masseater/${repository}/.github/workflows/${workflow}@refs/heads/main`,
  ...optionalEnvironment(environment),
});

/** @hime5 repositories.shared-keys.test.fake-token */
const FAKE_TOKEN: SecretsStoreSecret = {
  get: () => Promise.resolve("fake-claude-oauth-token"),
};

/** @hime5 repositories.shared-keys.test.unread-token */
const UNREAD_TOKEN: SecretsStoreSecret = {
  get: () => Promise.reject(new Error("CLAUDE_CODE_OAUTH_TOKEN must not be read")),
};

/** @hime5 repositories.shared-keys.test.grants */
const REAL_SHARED_GRANTS = grantPolicies({ accountId: "account", zoneId: "zone" }).shared;

/** @hime5 repositories.shared-keys.test.awesome-id */
const AWESOME_ID = "1492112809";

/** @hime5 repositories.shared-keys.test.ecosystems-id */
const ECOSYSTEMS_ID = "1473813525";

/** @hime5 repositories.shared-keys.test.agent-plugins-id */
const AGENT_PLUGINS_ID = "1416128320";

/** @hime5 repositories.shared-keys.test.mirucord-id */
const MIRUCORD_ID = "1411929170";

/** @hime5 repositories.shared-keys.test.denied-claims */
const DENIED_CLAIMS: readonly (typeof Claims.Type)[] = [
  claimsFor({
    repository: "awesome-effect-ts-libraries",
    repositoryId: AWESOME_ID,
    workflow: "verify.yml",
  }),
  claimsFor({
    repository: "ecosystems",
    repositoryId: ECOSYSTEMS_ID,
    workflow: "verify.yml",
  }),
  claimsFor({
    repository: "ecosystems",
    repositoryId: ECOSYSTEMS_ID,
    workflow: "publish.yml",
  }),
  BASE_CLAIMS,
  claimsFor({
    repository: "masseater.dev",
    repositoryId: BASE_CLAIMS.repository_id,
    workflow: "daily.yml",
    environment: "daily",
  }),
  claimsFor({
    repository: "masseater.dev",
    repositoryId: BASE_CLAIMS.repository_id,
    workflow: "deploy.yml",
    environment: "production",
  }),
  claimsFor({
    repository: "agent-plugins",
    repositoryId: AGENT_PLUGINS_ID,
    workflow: "verify.yml",
  }),
  claimsFor({
    repository: "agent-plugins",
    repositoryId: AGENT_PLUGINS_ID,
    workflow: "daily.yml",
  }),
  claimsFor({
    repository: "mirucord",
    repositoryId: MIRUCORD_ID,
    workflow: "verify.yml",
  }),
  {
    ...claimsFor({
      repository: "ecosystems",
      repositoryId: ECOSYSTEMS_ID,
      workflow: "daily.yml",
    }),
    workflow_ref: "masseater/ecosystems/scripts/daily.yml@refs/heads/main",
  },
];

test("許可されたワークフローには CLAUDE_CODE_OAUTH_TOKEN を払い出す", () =>
  Effect.runPromise(
    Effect.gen(function* granted() {
      const refresh = yield* issueSharedKeys({
        token: FAKE_TOKEN,
        grants: REAL_SHARED_GRANTS,
        claims: claimsFor({
          repository: "awesome-effect-ts-libraries",
          repositoryId: AWESOME_ID,
          workflow: "refresh.yml",
        }),
      });
      const ecosystemsDaily = yield* issueSharedKeys({
        token: FAKE_TOKEN,
        grants: REAL_SHARED_GRANTS,
        claims: claimsFor({
          repository: "ecosystems",
          repositoryId: ECOSYSTEMS_ID,
          workflow: "daily.yml",
        }),
      });

      expect(refresh).toStrictEqual(
        Option.some({ claudeCodeOauthToken: "fake-claude-oauth-token" }),
      );
      expect(ecosystemsDaily).toStrictEqual(
        Option.some({ claudeCodeOauthToken: "fake-claude-oauth-token" }),
      );
    }),
  ));

test("許可されていないワークフローやリポジトリでは秘密値を読まずに払い出さない", () =>
  Effect.runPromise(
    Effect.gen(function* denied() {
      const issued = yield* Effect.forEach(
        DENIED_CLAIMS,
        (claims) => issueSharedKeys({ token: UNREAD_TOKEN, grants: REAL_SHARED_GRANTS, claims }),
        { concurrency: 1 },
      );

      expect(issued).toStrictEqual(Arr.makeBy(DENIED_CLAIMS.length, () => Option.none()));
    }),
  ));

/** @hime5 repositories.shared-keys.test.environment-grants */
const ENVIRONMENT_GRANTS: Readonly<Record<string, readonly string[]>> = {
  [`${BASE_CLAIMS.repository_id}/judge`]: ["judge.yml"],
};

const issueForEnvironment = (
  token: SecretsStoreSecret,
  workflow: string,
  environment?: string,
): ReturnType<typeof issueSharedKeys> => {
  const claims = claimsFor({
    repository: "masseater.dev",
    repositoryId: BASE_CLAIMS.repository_id,
    workflow,
    ...optionalEnvironment(environment),
  });
  return issueSharedKeys({ token, grants: ENVIRONMENT_GRANTS, claims });
};

test("環境限定の shared 許可はリポジトリ・環境・ワークフローがすべて一致したときだけ払い出す", () =>
  Effect.runPromise(
    Effect.gen(function* environmentScoped() {
      const allowed = yield* issueForEnvironment(FAKE_TOKEN, "judge.yml", "judge");
      const withoutEnvironment = yield* issueForEnvironment(UNREAD_TOKEN, "judge.yml");
      const otherEnvironment = yield* issueForEnvironment(UNREAD_TOKEN, "judge.yml", "production");
      const otherWorkflow = yield* issueForEnvironment(UNREAD_TOKEN, "verify.yml", "judge");

      expect(allowed).toStrictEqual(
        Option.some({ claudeCodeOauthToken: "fake-claude-oauth-token" }),
      );
      expect(withoutEnvironment).toStrictEqual(Option.none());
      expect(otherEnvironment).toStrictEqual(Option.none());
      expect(otherWorkflow).toStrictEqual(Option.none());
    }),
  ));

test("全種類を要求しても未許可ワークフローの応答には claudeCodeOauthToken が入らない", () =>
  Effect.runPromise(
    Effect.gen(function* omittedFromAllKinds() {
      const kinds = yield* selectKinds(new URLSearchParams(""));
      const issued = yield* issueKinds({
        kinds,
        issuers: {
          cloudflare: Effect.succeedSome({ token: "cf-token", accountId: "account" }),
          github: Effect.succeedNone,
          npm: Effect.succeedNone,
          atproto: Effect.succeedNone,
          shared: issueSharedKeys({
            token: UNREAD_TOKEN,
            grants: REAL_SHARED_GRANTS,
            claims: BASE_CLAIMS,
          }),
          secrets: Effect.succeedNone,
        },
      });

      expect(issued).toStrictEqual({ token: "cf-token", accountId: "account" });
    }),
  ));

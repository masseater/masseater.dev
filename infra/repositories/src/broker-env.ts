import { D1, SecretsStore } from "@alchemy.run/cloudflare";
import { RemovalPolicy, makeRandom } from "alchemy";
import {
  Config,
  Effect,
  Option,
  Record as Rec,
  Redacted,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { PREFIX } from "#/config/index.ts";
import { grantBindings, HUB_SECRETS, WORKFLOW_GITHUB_GRANTS } from "#/credential/index.ts";
import type { GitHubAppEnv, HubSecretName } from "#/credential/index.ts";

/** @hime5 repositories.broker-env.github-app-database */
const GITHUB_APP_DATABASE = `${PREFIX}GitHubApp-prod-zcxmorxkzgzaqw2z-japan`;

/** @hime5 repositories.broker-env.japan-database-hint */
const JAPAN_DATABASE_HINT = "apac";

/** @hime5 repositories.broker-env.seal-key-bytes */
const SEAL_KEY_BYTES = 32;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const npmTokenBinding = Effect.fn("npmTokenBinding")(function* npmTokenBinding(
  store: SecretsStore.Store,
) {
  const token = yield* Config.option(Config.Redacted("NPM_TOKEN"));
  const filled = pipe(
    token,
    Option.filter((value) => Redacted.value(value) !== ""),
  );
  if (Option.isNone(filled)) {
    return {};
  }
  const NPM_TOKEN = yield* SecretsStore.Secret("CiNpmToken", {
    store,
    name: `${PREFIX}ci-npm-token`,
    value: filled.value,
  });
  return { NPM_TOKEN };
});

export const encodedGrants = Effect.fn("encodedGrants")(function* encodedGrants(
  ids: Readonly<{ accountId: string; zoneId: string }>,
) {
  const bindings = grantBindings(ids);
  return yield* Effect.all(
    {
      GRANTS: encodeJson(bindings.GRANTS),
      GRANT_PROFILES: encodeJson(bindings.GRANT_PROFILES),
      WORKFLOW_GRANTS: encodeJson(WORKFLOW_GITHUB_GRANTS),
    },
    { concurrency: 1 },
  ).pipe(Effect.orDie);
});

/** @hime5 repositories.broker-env.generated-hub-secrets */
const GENERATED_HUB_SECRETS: ReadonlySet<HubSecretName> = new Set([
  HUB_SECRETS.PLOVER_PROBE_SECRET,
]);

const hubSecretName = (name: HubSecretName): string =>
  `${PREFIX}hub-${pipe(name, Str.toLowerCase, Str.replaceAll("_", "-"))}`;

const hubKeys = Effect.fn("hubKeys")(function* hubKeys(store: SecretsStore.Store) {
  const keys = pipe(
    HUB_SECRETS,
    Rec.map((name) =>
      Effect.gen(function* hubKey() {
        const props = { store, name: hubSecretName(name) };
        if (GENERATED_HUB_SECRETS.has(name)) {
          const generated = yield* makeRandom(`Hub${name}Value`);
          return yield* SecretsStore.Secret(`Hub${name}`, { ...props, value: generated });
        }
        const supplied = yield* Config.Redacted(name);
        return yield* SecretsStore.Secret(`Hub${name}`, { ...props, value: supplied });
      }),
    ),
  );
  return yield* Effect.all(keys, { concurrency: 1 });
});

export const ciKeys = Effect.fn("ciKeys")(function* ciKeys(store: SecretsStore.Store) {
  const CLAUDE_CODE_OAUTH_TOKEN = yield* SecretsStore.Secret("CiClaudeCodeOauthToken", {
    store,
    name: `${PREFIX}ci-claude-code-oauth-token`,
    value: yield* Config.Redacted("CLAUDE_CODE_OAUTH_TOKEN"),
  });
  return {
    CLAUDE_CODE_OAUTH_TOKEN,
    ...(yield* npmTokenBinding(store)),
    ...(yield* hubKeys(store)),
  };
});

/** @hime5 repositories.broker-env.github-app-store */
export const githubAppStore = Effect.all(
  {
    GITHUB_APP: D1.Database("GitHubAppJapan", {
      name: GITHUB_APP_DATABASE,
      primaryLocationHint: JAPAN_DATABASE_HINT,
      migrations: "./github-app-migrations",
    }).pipe(RemovalPolicy.protect()),
    SEAL_KEY: makeRandom("SealKey", { bytes: SEAL_KEY_BYTES }),
  },
  { concurrency: 1 },
).pipe(Effect.map((store) => store satisfies Readonly<Record<keyof GitHubAppEnv, unknown>>));

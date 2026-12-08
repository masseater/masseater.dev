import { Effect, Option, Record as Rec, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { HUB_SECRETS, grantPolicies } from "./credential-grants.ts";
import type { HubSecretName } from "./credential-grants.ts";
import type { Claims } from "./github-oidc.ts";
import { issueHubSecrets } from "./hub-secrets.ts";

/** @hime5 repositories.hub-secrets.test.mirucord */
const MIRUCORD: typeof Claims.Type = {
  repository_owner: "masseater",
  repository_owner_id: "62135405",
  repository: "masseater/mirucord",
  repository_id: "1411929170",
  event_name: "push",
  ref: "refs/heads/main",
  run_id: "1",
  run_attempt: "1",
  workflow_ref: "masseater/mirucord/.github/workflows/verify.yml@refs/heads/main",
};

const fakeStore = (name: HubSecretName): SecretsStoreSecret => ({
  get: () => Promise.resolve(`fake-${name}`),
});

/** @hime5 repositories.hub-secrets.test.secrets */
const secrets = pipe(HUB_SECRETS, Rec.map(fakeStore));

/** @hime5 repositories.hub-secrets.test.grants */
const grants = grantPolicies({ accountId: "account", zoneId: "zone" }).secrets;

test("a repository reads only the hub secrets granted to it", () =>
  Effect.runPromise(
    Effect.gen(function* granted() {
      const issued = yield* issueHubSecrets({ secrets, grants, claims: MIRUCORD });

      expect(issued).toStrictEqual(
        Option.some({
          secrets: {
            DISCORD_BOT_TOKEN: "fake-DISCORD_BOT_TOKEN",
            DISCORD_CLIENT_SECRET: "fake-DISCORD_CLIENT_SECRET",
            FLY_API_TOKEN: "fake-FLY_API_TOKEN",
          },
        }),
      );
    }),
  ));

test("a repository without a hub grant gets no secrets kind at all", () =>
  Effect.runPromise(
    Effect.gen(function* ungranted() {
      const issued = yield* issueHubSecrets({
        secrets,
        grants,
        claims: { ...MIRUCORD, repository_id: "42" },
      });

      expect(issued).toStrictEqual(Option.none());
    }),
  ));

import { Option } from "effect";
import { expect, test } from "vite-plus/test";

import { WORKFLOW_GITHUB_GRANTS } from "./credential-grants.ts";
import { githubGrantOf } from "./github-oidc.ts";
import type { Claims } from "./github-oidc.ts";

/** @hime5 repositories.github-grant.test.ecosystems-id */
const ECOSYSTEMS_ID = "1473813525";

/** @hime5 repositories.github-grant.test.table */
const TABLE = {
  github: {
    [ECOSYSTEMS_ID]: { permissions: { contents: "write" }, repositories: ["ecosystems"] },
    [`${ECOSYSTEMS_ID}/reader`]: { permissions: { contents: "read", metadata: "read" } },
  },
  workflows: WORKFLOW_GITHUB_GRANTS,
};

/** @hime5 repositories.github-grant.test.publish */
const PUBLISH: typeof Claims.Type = {
  repository_owner: "masseater",
  repository_owner_id: "62135405",
  repository: "masseater/ecosystems",
  repository_id: ECOSYSTEMS_ID,
  event_name: "push",
  ref: "refs/heads/main",
  run_id: "1",
  run_attempt: "1",
  workflow_ref: "masseater/ecosystems/.github/workflows/publish.yml@refs/heads/main",
};

/** @hime5 repositories.github-grant.test.tag-grant */
const TAG_GRANT = {
  permissions: { contents: "write", workflows: "write", metadata: "read" },
  repositories: ["ecosystems"],
};

test("the publish workflow grant covers only its own repository", () => {
  expect(githubGrantOf(TABLE)(PUBLISH)).toStrictEqual(Option.some(TAG_GRANT));
});

test("a job in an environment with its own github grant gets that grant, not the workflow grant", () => {
  expect(githubGrantOf(TABLE)({ ...PUBLISH, environment: "reader" })).toStrictEqual(
    Option.some({ permissions: { contents: "read", metadata: "read" } }),
  );
});

test("a job in an environment without its own github grant falls back to the workflow grant", () => {
  expect(githubGrantOf(TABLE)({ ...PUBLISH, environment: "release" })).toStrictEqual(
    Option.some(TAG_GRANT),
  );
});

test("a job outside the workflow table gets the repository grant", () => {
  const verify = {
    ...PUBLISH,
    workflow_ref: "masseater/ecosystems/.github/workflows/verify.yml@refs/heads/main",
  };

  expect(githubGrantOf(TABLE)(verify)).toStrictEqual(
    Option.some({ permissions: { contents: "write" }, repositories: ["ecosystems"] }),
  );
});

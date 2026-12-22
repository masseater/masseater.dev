import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { WORKFLOW_GITHUB_GRANTS, grantPolicies } from "./credential-grants.ts";
import type { Claims } from "./github-oidc.ts";
import {
  githubGrantOf,
  grantKeys,
  isGranted,
  isSharedGranted,
  sourceWorkflows,
  workflowFile,
  workflowGrant,
} from "./github-oidc.ts";

/** @hime5 repositories.github-oidc.test.push */
const PUSH: typeof Claims.Type = {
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

const inEnvironment = (environment: string): typeof Claims.Type => ({ ...PUSH, environment });

/** @hime5 repositories.github-oidc.test.grants */
const GRANTS: Readonly<Record<string, string>> = {
  "1411948414": "deploy",
  "1411948414/github": "github",
};

const grantFor = (claims: typeof Claims.Type): Option.Option<string> =>
  Arr.findFirst(grantKeys(claims), (key) => Rec.get(GRANTS, key));

test("a job without an environment is looked up by repository id", () => {
  expect(grantKeys(PUSH)).toStrictEqual(["1411948414"]);
  expect(grantFor(PUSH)).toStrictEqual(Option.some("deploy"));
});

test("a job in an environment prefers the environment grant", () => {
  expect(grantFor(inEnvironment("github"))).toStrictEqual(Option.some("github"));
});

test("an environment without its own grant falls back to the repository", () => {
  expect(grantKeys(inEnvironment("production"))).toStrictEqual([
    "1411948414/production",
    "1411948414",
  ]);
  expect(grantFor(inEnvironment("production"))).toStrictEqual(Option.some("deploy"));
});

/** @hime5 repositories.github-oidc.test.unlisted-id */
const UNLISTED_ID = "42";

test("a repository that takes the name of a granted one is not granted by that name", () => {
  const renamed = { ...PUSH, repository_id: UNLISTED_ID };

  expect(grantFor(renamed)).toStrictEqual(Option.none());
});

test("the workflow file is read from the workflow ref", () => {
  expect(workflowFile(PUSH)).toStrictEqual(Option.some("verify.yml"));
  expect(
    workflowFile({
      ...PUSH,
      workflow_ref: "masseater/masseater.dev/.github/workflows/release.yml@refs/heads/main",
    }),
  ).toStrictEqual(Option.some("release.yml"));
  expect(workflowFile({ ...PUSH, workflow_ref: "malformed" })).toStrictEqual(Option.none());
});

/** @hime5 repositories.github-oidc.test.broker-grants */
const BROKER_GRANTS = {
  ...grantPolicies({ accountId: "account", zoneId: "zone" }),
  workflows: WORKFLOW_GITHUB_GRANTS,
};

/** @hime5 repositories.github-oidc.test.unlisted */
const UNLISTED = "not-listed";

/** @hime5 repositories.github-oidc.test.bot-permission-names */
const BOT_PERMISSION_NAMES = ["contents", "metadata", "pull_requests"];

const jobIn = ({
  repository,
  workflow,
}: Readonly<{ repository: string; workflow: string }>): typeof Claims.Type => ({
  ...PUSH,
  repository: `masseater/${repository}`,
  repository_id: UNLISTED_ID,
  workflow_ref: `masseater/${repository}/.github/workflows/${workflow}@refs/heads/main`,
});

const isListedForNpm = (claims: typeof Claims.Type): boolean =>
  Arr.some(grantKeys(claims), (key) => Arr.contains(BROKER_GRANTS.npm, key));

test("the real tables grant masseater.dev with and without the github environment", () => {
  expect(isGranted(BROKER_GRANTS)(PUSH)).toBe(true);
  expect(isGranted(BROKER_GRANTS)(inEnvironment("github"))).toBe(true);
});

test("the real tables grant nothing to a repository they do not list", () => {
  const unlisted = jobIn({ repository: UNLISTED, workflow: "verify.yml" });

  expect(isGranted(BROKER_GRANTS)(unlisted)).toBe(false);
  expect(isGranted(BROKER_GRANTS)({ ...unlisted, environment: "github" })).toBe(false);
  expect(isGranted(BROKER_GRANTS)({ ...unlisted, environment: "npm" })).toBe(false);
});

test("agent-plugins の verify.yml は実テーブルで許可され、metadata:read の GitHub トークンだけを受け取る", () => {
  const agentPluginsVerify = {
    ...jobIn({ repository: "agent-plugins", workflow: "verify.yml" }),
    repository_id: "1416128320",
  };

  expect(isGranted(BROKER_GRANTS)(agentPluginsVerify)).toBe(true);
  expect(githubGrantOf(BROKER_GRANTS)(agentPluginsVerify)).toStrictEqual(
    Option.some({ permissions: { metadata: "read" }, repositories: ["agent-plugins"] }),
  );
  expect(isSharedGranted(BROKER_GRANTS.shared)(agentPluginsVerify)).toBe(false);
});

test("oxlint の 2 ライブラリ・sts2・pod-rattle と切り出した 11 リポジトリの verify.yml と cache.yml は実テーブルで許可される", () => {
  const jobs = pipe(
    [
      { repository: "oxlint-typed-rules", id: "1503930287" },
      { repository: "oxlint-plugin-decision", id: "1503940227" },
      { repository: "sts2", id: "1504132690" },
      { repository: "pod-rattle", id: "1504132930" },
      { repository: "seikin-dance", id: "1504377643" },
      { repository: "plover", id: "1504377694" },
      { repository: "labs", id: "1504377752" },
      { repository: "sashi", id: "1504377803" },
      { repository: "mosaic", id: "1504377851" },
      { repository: "decision-bench", id: "1504377893" },
      { repository: "ocr-decide", id: "1504377942" },
      { repository: "med-db", id: "1504377983" },
      { repository: "portfolio", id: "1504378052" },
      { repository: "rpp-kit", id: "1505448033" },
    ],
    Arr.flatMap(({ repository, id }) =>
      pipe(
        ["verify.yml", "cache.yml"],
        Arr.map((workflow) => ({ ...jobIn({ repository, workflow }), repository_id: id })),
      ),
    ),
  );

  const granted = pipe(jobs, Arr.map(isGranted(BROKER_GRANTS)));

  expect(granted).toStrictEqual(Arr.makeBy(jobs.length, () => true));
});

test("vpa、リンター 6 つ、msch の verify.yml と cache.yml は実テーブルで許可される", () => {
  const repositories = [
    { repository: "vpa", id: "1504098898" },
    { repository: "y8", id: "1504099940" },
    { repository: "fu4", id: "1504099976" },
    { repository: "wism", id: "1504100008" },
    { repository: "h56m", id: "1504100048" },
    { repository: "hime5", id: "1504100087" },
    { repository: "fumx", id: "1504100122" },
    { repository: "msch", id: "1504542952" },
  ];
  const jobs = pipe(
    repositories,
    Arr.flatMap(({ repository, id }) =>
      pipe(
        ["verify.yml", "cache.yml"],
        Arr.map((workflow) => ({ ...jobIn({ repository, workflow }), repository_id: id })),
      ),
    ),
  );

  const granted = pipe(jobs, Arr.map(isGranted(BROKER_GRANTS)));

  expect(granted).toStrictEqual(Arr.makeBy(jobs.length, () => true));
});

test("アーカイブ済みの msa・geigeki-kaiiki・lint-kit は verify.yml で許可されない", () => {
  const archived = [
    { ...jobIn({ repository: "msa", workflow: "verify.yml" }), repository_id: "1420519505" },
    {
      ...jobIn({ repository: "geigeki-kaiiki", workflow: "verify.yml" }),
      repository_id: "1443911830",
    },
    { ...jobIn({ repository: "lint-kit", workflow: "verify.yml" }), repository_id: "1413881435" },
  ];

  const granted = pipe(archived, Arr.map(isGranted(BROKER_GRANTS)));

  expect(granted).toStrictEqual([false, false, false]);
});

test("shared の実テーブルは許可されたリポジトリとワークフローだけを許可する", () => {
  const awesomeRefresh = {
    ...jobIn({ repository: "awesome-effect-ts-libraries", workflow: "refresh.yml" }),
    repository_id: "1492112809",
  };
  const awesomeVerify = {
    ...jobIn({ repository: "awesome-effect-ts-libraries", workflow: "verify.yml" }),
    repository_id: "1492112809",
  };
  const ecosystemsDaily = {
    ...jobIn({ repository: "ecosystems", workflow: "daily.yml" }),
    repository_id: "1473813525",
  };
  const ecosystemsVerify = {
    ...jobIn({ repository: "ecosystems", workflow: "verify.yml" }),
    repository_id: "1473813525",
  };

  expect(isSharedGranted(BROKER_GRANTS.shared)(awesomeRefresh)).toBe(true);
  expect(isSharedGranted(BROKER_GRANTS.shared)(awesomeVerify)).toBe(false);
  expect(isSharedGranted(BROKER_GRANTS.shared)(ecosystemsDaily)).toBe(true);
  expect(isSharedGranted(BROKER_GRANTS.shared)(ecosystemsVerify)).toBe(false);
  expect(isSharedGranted(BROKER_GRANTS.shared)(PUSH)).toBe(false);
});

test("the real npm list grants only the npm environment of masseater.dev", () => {
  const elsewhere = jobIn({ repository: UNLISTED, workflow: "publish.yml" });

  expect(isListedForNpm(PUSH)).toBe(false);
  expect(isListedForNpm(inEnvironment("npm"))).toBe(true);
  expect(isGranted(BROKER_GRANTS)(inEnvironment("npm"))).toBe(true);
  expect(isListedForNpm(elsewhere)).toBe(false);
  expect(isListedForNpm({ ...elsewhere, environment: "npm" })).toBe(false);
});

const isListedForAtproto = (claims: typeof Claims.Type): boolean =>
  Arr.some(grantKeys(claims), (key) => Arr.contains(BROKER_GRANTS.atproto, key));

test("the real atproto list grants only the standard-site environment of portfolio", () => {
  const portfolio = {
    ...jobIn({ repository: "portfolio", workflow: "verify.yml" }),
    repository_id: "1504378052",
  };
  const elsewhere = jobIn({ repository: UNLISTED, workflow: "verify.yml" });

  expect(isListedForAtproto(portfolio)).toBe(false);
  expect(isListedForAtproto({ ...portfolio, environment: "production" })).toBe(false);
  expect(isListedForAtproto({ ...portfolio, environment: "standard-site" })).toBe(true);
  expect(isListedForAtproto(inEnvironment("bootstrap"))).toBe(false);
  expect(isListedForAtproto({ ...elsewhere, environment: "standard-site" })).toBe(false);
});

test("a bot workflow in an unlisted repository is granted for that repository alone", () => {
  const release = jobIn({ repository: UNLISTED, workflow: "release.yml" });

  expect(isGranted(BROKER_GRANTS)(release)).toBe(true);
  expect(workflowGrant(BROKER_GRANTS.workflows)(release)).toStrictEqual(
    Option.some({
      permissions: { contents: "write", pull_requests: "write", metadata: "read" },
      repositories: [UNLISTED],
    }),
  );
});

test("the merge queue may also update workflow files when it merges main into a pull request", () => {
  const queue = jobIn({ repository: UNLISTED, workflow: "update-branches.yml" });

  expect(workflowGrant(BROKER_GRANTS.workflows)(queue)).toStrictEqual(
    Option.some({
      permissions: {
        contents: "write",
        pull_requests: "write",
        metadata: "read",
        workflows: "write",
      },
      repositories: [UNLISTED],
    }),
  );
});

test("a workflow outside the workflow table in an unlisted repository is not granted", () => {
  const deploy = jobIn({ repository: UNLISTED, workflow: "deploy.yml" });
  const outsideWorkflows = {
    ...deploy,
    workflow_ref: `masseater/${UNLISTED}/scripts/release.yml@refs/heads/main`,
  };

  expect(workflowGrant(BROKER_GRANTS.workflows)(deploy)).toStrictEqual(Option.none());
  expect(isGranted(BROKER_GRANTS)(deploy)).toBe(false);
  expect(workflowGrant(BROKER_GRANTS.workflows)(outsideWorkflows)).toStrictEqual(Option.none());
  expect(isGranted(BROKER_GRANTS)(outsideWorkflows)).toBe(false);
});

test("the publish workflow grant can only tag, including commits that change workflows", () => {
  const publish = jobIn({ repository: UNLISTED, workflow: "publish.yml" });

  expect(workflowGrant(BROKER_GRANTS.workflows)(publish)).toStrictEqual(
    Option.some({
      permissions: { contents: "write", workflows: "write", metadata: "read" },
      repositories: [UNLISTED],
    }),
  );
});

test("every bot workflow grant except the merge queue and publish carries only contents, pull request and metadata permissions", () => {
  const files = pipe(
    Rec.keys(BROKER_GRANTS.workflows),
    Arr.filter((workflow) => workflow !== "update-branches.yml" && workflow !== "publish.yml"),
  );
  const grants = pipe(
    files,
    Arr.map((workflow) =>
      workflowGrant(BROKER_GRANTS.workflows)(jobIn({ repository: UNLISTED, workflow })),
    ),
    Arr.getSomes,
  );

  expect(Arr.isReadonlyArrayNonEmpty(files)).toBe(true);
  expect(grants).toHaveLength(files.length);
  expect(
    pipe(
      grants,
      Arr.flatMap(({ permissions }) => Rec.keys(permissions)),
      Arr.difference(BOT_PERMISSION_NAMES),
    ),
  ).toStrictEqual([]);
});

const grantsIn = (
  claims: typeof Claims.Type,
  isSource: (repository: string) => Effect.Effect<boolean>,
): Effect.Effect<typeof BROKER_GRANTS> =>
  sourceWorkflows({ workflows: BROKER_GRANTS.workflows, isSource })(claims).pipe(
    Effect.map((workflows) => ({ ...BROKER_GRANTS, workflows })),
  );

const asked = (answer: boolean) => (): Effect.Effect<boolean> => Effect.succeed(answer);

const unasked = (repository: string): Effect.Effect<boolean> =>
  Effect.die(`${repository} must not be looked up`);

/** @hime5 repositories.github-oidc.test.bot-release */
const BOT_RELEASE = jobIn({ repository: UNLISTED, workflow: "release.yml" });

test("a bot workflow in a fork of someone else's repository gets no workflow grant and is not granted", () =>
  Effect.runPromise(
    Effect.gen(function* fork() {
      const grants = yield* grantsIn(BOT_RELEASE, asked(false));

      expect(workflowGrant(grants.workflows)(BOT_RELEASE)).toStrictEqual(Option.none());
      expect(isGranted(grants)(BOT_RELEASE)).toBe(false);
    }),
  ));

test("a bot workflow in the owner's own repository keeps its workflow grant", () =>
  Effect.runPromise(
    Effect.gen(function* source() {
      const grants = yield* grantsIn(BOT_RELEASE, (repository) =>
        Effect.succeed(repository === UNLISTED),
      );

      expect(grants.workflows).toStrictEqual(BROKER_GRANTS.workflows);
      expect(isGranted(grants)(BOT_RELEASE)).toBe(true);
    }),
  ));

test("a fork listed by id keeps its listed grants but loses the workflow grant", () =>
  Effect.runPromise(
    Effect.gen(function* listedFork() {
      const release = {
        ...jobIn({ repository: "masseater.dev", workflow: "release.yml" }),
        repository_id: PUSH.repository_id,
      };
      const grants = yield* grantsIn(release, asked(false));

      expect(workflowGrant(grants.workflows)(release)).toStrictEqual(Option.none());
      expect(isGranted(grants)(release)).toBe(true);
    }),
  ));

test("a workflow outside the workflow table is decided without asking whether the repository is a fork", () =>
  Effect.runPromise(
    Effect.gen(function* outsideTable() {
      const grants = yield* grantsIn(PUSH, unasked);

      expect(grants.workflows).toStrictEqual(BROKER_GRANTS.workflows);
    }),
  ));

import {
  getForkPrContributorApprovalPermissionsRepository,
  getGithubActionsDefaultWorkflowPermissionsRepository,
  getGithubActionsPermissionsRepository,
  listEnvironmentSecrets,
  listEnvironmentVariables,
  listRepoSecrets,
  listRepoVariables,
} from "@distilled.cloud/github/actions";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import type { GithubOpContext, GithubOpError } from "@distilled.cloud/github/Protocol";
import {
  checkVulnerabilityAlerts,
  get,
  getAllEnvironments,
  getPages,
  listAutolinks,
  listDeployKeys,
  listDeploymentBranchPolicies,
} from "@distilled.cloud/github/repos";
import { Array as Arr, Console, Effect, Schema, Struct, pipe } from "effect";
import { Command } from "effect/cli";

import { OWNER, repositories } from "#/manage-repositories/index.ts";

/** @hime5 repositories.repository-settings-command.page-size */
const PAGE_SIZE = 100;

/** @hime5 repositories.repository-settings-command.section */
type Section = readonly [
  label: string,
  read: Effect.Effect<unknown, GithubOpError, GithubOpContext>,
];

/** @hime5 repositories.repository-settings-command.named */
type Named = Readonly<{ name: string }>;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const namesOf = (listed: readonly Named[]): readonly string[] =>
  pipe(
    listed,
    Arr.map(({ name }) => name),
  );

const secretNames = Effect.map(({ secrets }: Readonly<{ secrets: readonly Named[] }>) =>
  namesOf(secrets),
);

const variableNames = Effect.map(({ variables }: Readonly<{ variables: readonly Named[] }>) =>
  namesOf(variables),
);

const count = Effect.map((listed: readonly unknown[]) => Arr.length(listed));

/** @hime5 repositories.repository-settings-command.repository-fields */
const REPOSITORY_FIELDS = [
  "default_branch",
  "has_wiki",
  "has_projects",
  "has_discussions",
  "topics",
  "web_commit_signoff_required",
  "security_and_analysis",
] as const;

/** @hime5 repositories.repository-settings-command.pages-fields */
const PAGES_FIELDS = ["build_type", "source", "cname", "https_enforced"] as const;

const print = (repo: string, [label, read]: Section): Effect.Effect<void, never, GithubOpContext> =>
  read.pipe(
    Effect.catchTag("NotFound", () => Effect.succeed("none")),
    Effect.tapError((failure) => Effect.logDebug("settings.unreadable", failure)),
    Effect.orElseSucceed(() => "unreadable"),
    Effect.flatMap(encodeJson),
    Effect.orDie,
    Effect.flatMap((value) => Console.log(`${repo} ${label} ${value}`)),
  );

const printAll = (
  repo: string,
  sections: readonly Section[],
): Effect.Effect<void, never, GithubOpContext> =>
  Effect.forEach(sections, (section) => print(repo, section), { concurrency: 1, discard: true });

const environmentSections = (repo: string, name: string): readonly Section[] => {
  const target = { owner: OWNER, repo, environment_name: name, per_page: PAGE_SIZE };
  return [
    [`environment ${name} branches`, listDeploymentBranchPolicies(target)],
    [`environment ${name} secrets`, secretNames(listEnvironmentSecrets(target))],
    [`environment ${name} variables`, variableNames(listEnvironmentVariables(target))],
  ];
};

const repositorySections = (repo: string): readonly Section[] => {
  const target = { owner: OWNER, repo };
  const page = { ...target, per_page: PAGE_SIZE };
  return [
    ["repository", get(target).pipe(Effect.map(Struct.pick(REPOSITORY_FIELDS)))],
    ["actions", getGithubActionsPermissionsRepository(target)],
    ["workflow", getGithubActionsDefaultWorkflowPermissionsRepository(target)],
    ["fork-approval", getForkPrContributorApprovalPermissionsRepository(target)],
    ["secrets", secretNames(listRepoSecrets(page))],
    ["variables", variableNames(listRepoVariables(page))],
    ["deploy-keys", count(listDeployKeys(target))],
    ["autolinks", count(listAutolinks(target))],
    ["vulnerability-alerts", Effect.as(checkVulnerabilityAlerts(target), true)],
    ["pages", getPages(target).pipe(Effect.map(Struct.pick(PAGES_FIELDS)))],
    ["environments", getAllEnvironments(page)],
  ];
};

const printRepository = Effect.fn(function* printRepository(repo: string) {
  yield* printAll(repo, repositorySections(repo));
  const { environments } = yield* getAllEnvironments({
    owner: OWNER,
    repo,
    per_page: PAGE_SIZE,
  });
  yield* Effect.forEach(
    environments,
    ({ name }) => printAll(repo, environmentSections(repo, name)),
    { concurrency: 1, discard: true },
  );
});

/** @hime5 repositories.repository-settings-command.repository-settings */
const repositorySettings = Effect.gen(function* repositorySettings() {
  const managed = yield* repositories;
  const published = pipe(
    managed,
    Arr.filter((repository) => !repository.private),
    namesOf,
  );
  yield* Effect.forEach(published, printRepository, { concurrency: 1, discard: true });
});

/**
 * @hime5 repositories.repository-settings-command.command
 * @internal
 */
export const command = Command.make("repository-settings", {}, () => repositorySettings).pipe(
  Command.provide(CredentialsFromEnv),
);

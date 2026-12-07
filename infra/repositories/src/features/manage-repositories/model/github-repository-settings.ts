import { succeed } from "alchemy/Provider";
import type { Provider } from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Effect } from "effect";

import { OWNER, updateRepository } from "./github-repositories.ts";
import type { ManagedRepository, RepositorySettingsProps } from "./github-repositories.ts";

export type RepositorySettingsResource = Resource<
  "MasseaterDev.GitHub.RepositorySettings",
  RepositorySettingsProps,
  RepositorySettingsProps
>;

const RepositorySettings = Resource<RepositorySettingsResource>(
  "MasseaterDev.GitHub.RepositorySettings",
  { defaultRemovalPolicy: "retain" },
);

export const settingsProvider = succeed(RepositorySettings, {
  reconcile: Effect.fn(function* reconcile({ news }) {
    yield* updateRepository(news);
    return news;
  }),
  delete: () => Effect.void,
});

const CODEX_PLUGIN = 1_197_915_304;

const ACTIONS_PULL_REQUEST_REPOSITORIES: ReadonlySet<number> = new Set([CODEX_PLUGIN]);

const MASSEATER_DEV = 1_411_948_414;

const ISSUE_REPOSITORIES: ReadonlySet<number> = new Set([MASSEATER_DEV]);

export const settingsOf = (
  repository: ManagedRepository,
): Effect.Effect<unknown, never, Provider<RepositorySettingsResource>> =>
  RepositorySettings(`RepositorySettings${repository.id}`, {
    owner: OWNER,
    name: repository.name,
    allowUpdateBranch: true,
    squashMergeCommitTitle: "PR_TITLE",
    secretScanning: !repository.private,
    actionsCreatePullRequests: ACTIONS_PULL_REQUEST_REPOSITORIES.has(repository.id),
    collaboratorPullRequests: !repository.private,
    vulnerabilityReporting: !repository.private,
    issues: ISSUE_REPOSITORIES.has(repository.id),
  });

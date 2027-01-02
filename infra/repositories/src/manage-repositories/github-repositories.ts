import {
  listRepoWorkflows,
  setForkPrContributorApprovalPermissionsRepository,
  setGithubActionsDefaultWorkflowPermissionsRepository,
  setGithubActionsPermissionsRepository,
} from "@distilled.cloud/github/actions";
import { listReposAccessibleToInstallation } from "@distilled.cloud/github/apps";
import { CredentialsFromEnv } from "@distilled.cloud/github/Credentials";
import {
  createLabel,
  deleteLabel,
  listLabelsForRepo,
  updateLabel,
} from "@distilled.cloud/github/issues";
import type { Label as GitHubLabel } from "@distilled.cloud/github/issues";
import type { GithubOpContext, GithubOpError } from "@distilled.cloud/github/Protocol";
import {
  createPagesSite,
  enablePrivateVulnerabilityReporting,
  getBranch,
  getPages,
  update,
} from "@distilled.cloud/github/repos";
import type { UpdateRequest } from "@distilled.cloud/github/repos";
import { Array as Arr, Effect, Layer, ManagedRuntime, Option, String as Str, pipe } from "effect";
import { layer as fetchHttpClient } from "effect/http/FetchHttpClient";

/** @hime5 repositories.github-repositories.owner */
export const OWNER = "masseater";

/** @hime5 repositories.github-repositories.page-size */
const PAGE_SIZE = 100;

/** @hime5 repositories.github-repositories.first-page */
const FIRST_PAGE = 1;

/** @hime5 repositories.github-repositories.managed-repository */
export type ManagedRepository = Readonly<{
  id: number;
  name: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  owner: Readonly<{ login: string }> | null;
}>;

const isManaged = (repository: ManagedRepository): boolean =>
  Option.exists(Option.fromNullishOr(repository.owner), ({ login }) => login === OWNER) &&
  !repository.archived &&
  !repository.fork;

const listFrom = (
  number: number,
): Effect.Effect<readonly ManagedRepository[], never, GithubOpContext> =>
  listReposAccessibleToInstallation({ per_page: PAGE_SIZE, page: number }).pipe(
    Effect.orDie,
    Effect.flatMap(({ repositories: listed }) => {
      if (listed.length < PAGE_SIZE) {
        return Effect.succeed(listed);
      }
      return listFrom(number + FIRST_PAGE).pipe(Effect.map((rest) => [...listed, ...rest]));
    }),
  );

/** @hime5 repositories.github-repositories.git-hub-api */
const gitHubApi = ManagedRuntime.make(Layer.mergeAll(CredentialsFromEnv, fetchHttpClient));

/** @hime5 repositories.github-repositories.repositories */
export const repositories: Effect.Effect<readonly ManagedRepository[]> = Effect.promise(() =>
  gitHubApi.runPromise(listFrom(FIRST_PAGE)),
).pipe(Effect.map(Arr.filter(isManaged)));

const isUnarchiving =
  (ids: ReadonlySet<number>) =>
  (repository: ManagedRepository): boolean =>
    repository.archived && ids.has(repository.id);

const reopen = (repository: ManagedRepository): Effect.Effect<void, never, GithubOpContext> =>
  update({ owner: OWNER, repo: repository.name, archived: false }).pipe(
    Effect.orDie,
    Effect.asVoid,
  );

const unarchiveFrom = Effect.fn(function* unarchiveFrom(ids: ReadonlySet<number>) {
  const listed = yield* listFrom(FIRST_PAGE);
  const archived = pipe(listed, Arr.filter(isUnarchiving(ids)));
  yield* Effect.forEach(archived, reopen, {
    concurrency: 1,
    discard: true,
  });
});

export const unarchive = (ids: ReadonlySet<number>): Effect.Effect<void> =>
  Effect.promise(() => gitHubApi.runPromise(unarchiveFrom(ids)));

const isHiding =
  (ids: ReadonlySet<number>) =>
  (repository: ManagedRepository): boolean =>
    ids.has(repository.id) && !(repository.private && repository.archived);

const conceal = ({ name }: ManagedRepository): Effect.Effect<void, never, GithubOpContext> =>
  Effect.forEach(
    [{ archived: false }, { private: true }, { archived: true }],
    (change) => update({ owner: OWNER, repo: name, ...change }),
    { concurrency: 1, discard: true },
  ).pipe(Effect.orDie);

const hideFrom = Effect.fn(function* hideFrom(ids: ReadonlySet<number>) {
  const listed = yield* listFrom(FIRST_PAGE);
  const exposed = pipe(listed, Arr.filter(isHiding(ids)));
  yield* Effect.forEach(exposed, conceal, {
    concurrency: 1,
    discard: true,
  });
});

export const hide = (ids: ReadonlySet<number>): Effect.Effect<void> =>
  Effect.promise(() => gitHubApi.runPromise(hideFrom(ids)));

export const workflowFilesOf = (
  repository: ManagedRepository,
): Effect.Effect<ReadonlySet<string>> =>
  Effect.promise(() =>
    gitHubApi.runPromise(
      listRepoWorkflows({ owner: OWNER, repo: repository.name, per_page: PAGE_SIZE }).pipe(
        Effect.orDie,
      ),
    ),
  ).pipe(
    Effect.map(
      ({ workflows }) =>
        new Set(
          pipe(
            workflows,
            Arr.map(({ path }) => path),
          ),
        ),
    ),
  );

/** @hime5 repositories.github-repositories.repository-label */
export type RepositoryLabel = Readonly<{
  name: string;
  color: string;
  description: string;
}>;

/** @hime5 repositories.github-repositories.actions-policy */
export type ActionsPolicy = Readonly<{
  allowedActions: "all" | "local_only";
  shaPinningRequired: boolean;
  workflowToken: "read";
  forkApproval: "first_time_contributors" | "all_external_contributors";
}>;

/** @hime5 repositories.github-repositories.repository-settings-props */
export type RepositorySettingsProps = Readonly<{
  owner: string;
  name: string;
  allowUpdateBranch: boolean;
  squashMergeCommitTitle: NonNullable<UpdateRequest["squash_merge_commit_title"]>;
  secretScanning: boolean;
  actionsCreatePullRequests: boolean;
  collaboratorPullRequests: boolean;
  vulnerabilityReporting: boolean;
  issues: boolean;
  actions?: ActionsPolicy;
  labels?: readonly RepositoryLabel[];
  pages?: true;
}>;

/** @hime5 repositories.github-repositories.enabled */
const ENABLED = { status: "enabled" } as const;

const securityOf = (secretScanning: boolean): Pick<UpdateRequest, "security_and_analysis"> => {
  if (!secretScanning) {
    return {};
  }
  return {
    security_and_analysis: {
      secret_scanning: ENABLED,
      secret_scanning_push_protection: ENABLED,
    },
  };
};

const pullRequestsOf = (
  collaboratorPullRequests: boolean,
): Pick<UpdateRequest, "pull_request_creation_policy"> => {
  if (!collaboratorPullRequests) {
    return {};
  }
  return { pull_request_creation_policy: "collaborators_only" };
};

const reportVulnerabilities = (
  settings: RepositorySettingsProps,
): Effect.Effect<void, GithubOpError, GithubOpContext> =>
  Effect.when(
    enablePrivateVulnerabilityReporting({ owner: settings.owner, repo: settings.name }),
    Effect.succeed(settings.vulnerabilityReporting),
  ).pipe(Effect.asVoid);

const applyActionsPolicy = ({
  owner,
  name,
  actions,
}: RepositorySettingsProps): Effect.Effect<void, GithubOpError, GithubOpContext> =>
  Option.match(Option.fromNullishOr(actions), {
    onNone: () => Effect.void,
    onSome: ({ allowedActions, shaPinningRequired, forkApproval }) =>
      Effect.andThen(
        setGithubActionsPermissionsRepository({
          owner,
          repo: name,
          enabled: true,
          allowed_actions: allowedActions,
          sha_pinning_required: shaPinningRequired,
        }),
        setForkPrContributorApprovalPermissionsRepository({
          owner,
          repo: name,
          approval_policy: forkApproval,
        }),
      ).pipe(Effect.asVoid),
  });

const workflowTokenOf = ({
  actions,
}: RepositorySettingsProps): Readonly<{
  default_workflow_permissions?: ActionsPolicy["workflowToken"];
}> =>
  Option.match(Option.fromNullishOr(actions), {
    onNone: () => ({}),
    onSome: ({ workflowToken }) => ({ default_workflow_permissions: workflowToken }),
  });

const listLabelsFrom = (
  owner: string,
  repo: string,
  number: number,
): Effect.Effect<readonly GitHubLabel[], GithubOpError, GithubOpContext> =>
  listLabelsForRepo({ owner, repo, per_page: PAGE_SIZE, page: number }).pipe(
    Effect.filterOrElse(
      (listed) => listed.length < PAGE_SIZE,
      (listed) =>
        listLabelsFrom(owner, repo, number + FIRST_PAGE).pipe(
          Effect.map((rest) => [...listed, ...rest]),
        ),
    ),
  );

const labelKey = (name: string): string => Str.toLowerCase(name);

const labelMatches = (current: GitHubLabel, target: RepositoryLabel): boolean =>
  current.name === target.name &&
  Str.toLowerCase(current.color) === Str.toLowerCase(target.color) &&
  (current.description ?? "") === target.description;

const newNameOf = (current: string, target: string): Readonly<{ new_name?: string }> => {
  if (current === target) {
    return {};
  }
  return { new_name: target };
};

const reconcileLabel =
  (owner: string, repo: string, existing: readonly GitHubLabel[]) =>
  (target: RepositoryLabel): Effect.Effect<void, GithubOpError, GithubOpContext> =>
    pipe(
      existing,
      Arr.findFirst((current) => labelKey(current.name) === labelKey(target.name)),
      Option.match({
        onNone: () =>
          createLabel({
            owner,
            repo,
            name: target.name,
            color: target.color,
            description: target.description,
          }).pipe(Effect.asVoid),
        onSome: (current) => {
          if (labelMatches(current, target)) {
            return Effect.void;
          }
          return updateLabel({
            owner,
            repo,
            name: current.name,
            ...newNameOf(current.name, target.name),
            color: target.color,
            description: target.description,
          }).pipe(Effect.asVoid);
        },
      }),
    );

const syncLabels = Effect.fn(function* syncLabels(
  owner: string,
  repo: string,
  declared: readonly RepositoryLabel[],
) {
  const existing = yield* listLabelsFrom(owner, repo, FIRST_PAGE);
  yield* Effect.forEach(declared, reconcileLabel(owner, repo, existing), {
    concurrency: 1,
    discard: true,
  });
  const declaredKeys = new Set(
    pipe(
      declared,
      Arr.map(({ name }) => labelKey(name)),
    ),
  );
  const undeclared = pipe(
    existing,
    Arr.filter(({ name }) => !declaredKeys.has(labelKey(name))),
  );
  yield* Effect.forEach(
    undeclared,
    ({ name }) =>
      deleteLabel({ owner, repo, name }).pipe(Effect.catchTag("NotFound", () => Effect.void)),
    { concurrency: 1, discard: true },
  );
});

const applyLabels = (
  settings: RepositorySettingsProps,
): Effect.Effect<void, GithubOpError, GithubOpContext> =>
  Option.match(Option.fromNullishOr(settings.labels), {
    onNone: () => Effect.void,
    onSome: (labels) => syncLabels(settings.owner, settings.name, labels),
  });

/** @hime5 repositories.github-repositories.pages-source */
const PAGES_SOURCE = { branch: "gh-pages", path: "/" } as const;

const exists = (
  read: Effect.Effect<unknown, GithubOpError, GithubOpContext>,
): Effect.Effect<boolean, GithubOpError, GithubOpContext> =>
  read.pipe(
    Effect.as(true),
    Effect.catchTag("NotFound", () => Effect.succeed(false)),
  );

const servePages = Effect.fn(function* servePages({ owner, name, pages }: RepositorySettingsProps) {
  if (pages !== true || (yield* exists(getPages({ owner, repo: name })))) {
    return;
  }
  if (yield* exists(getBranch({ owner, repo: name, branch: PAGES_SOURCE.branch }))) {
    yield* createPagesSite({ owner, repo: name, source: PAGES_SOURCE });
  }
});

const applySettings = (
  settings: RepositorySettingsProps,
): Effect.Effect<void, never, GithubOpContext> =>
  Effect.andThen(
    update({
      owner: settings.owner,
      repo: settings.name,
      allow_update_branch: settings.allowUpdateBranch,
      has_issues: settings.issues,
      squash_merge_commit_title: settings.squashMergeCommitTitle,
      squash_merge_commit_message: "COMMIT_MESSAGES",
      ...securityOf(settings.secretScanning),
      ...pullRequestsOf(settings.collaboratorPullRequests),
    }),
    setGithubActionsDefaultWorkflowPermissionsRepository({
      owner: settings.owner,
      repo: settings.name,
      can_approve_pull_request_reviews: settings.actionsCreatePullRequests,
      ...workflowTokenOf(settings),
    }),
  ).pipe(
    Effect.andThen(reportVulnerabilities(settings)),
    Effect.andThen(applyActionsPolicy(settings)),
    Effect.andThen(applyLabels(settings)),
    Effect.andThen(servePages(settings)),
    Effect.orDie,
    Effect.asVoid,
  );

export const updateRepository = (settings: RepositorySettingsProps): Effect.Effect<void> =>
  Effect.promise(() => gitHubApi.runPromise(applySettings(settings)));

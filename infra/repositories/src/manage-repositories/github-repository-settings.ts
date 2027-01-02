import { isResolved } from "alchemy/Diff";
import type { Diff } from "alchemy/Diff";
import type { Input } from "alchemy/Input";
import { succeed } from "alchemy/Provider";
import type { Provider } from "alchemy/Provider";
import { Resource } from "alchemy/Resource";
import { Effect, Option } from "effect";

import { OWNER, updateRepository } from "./github-repositories.ts";
import type {
  ActionsPolicy,
  ManagedRepository,
  RepositoryLabel,
  RepositorySettingsProps,
} from "./github-repositories.ts";
import { isServedByPages } from "./repository-plan.ts";
import type { Target } from "./repository-plan.ts";

/** @hime5 repositories.github-repository-settings.repository-settings-resource */
export type RepositorySettingsResource = Resource<
  "MasseaterDev.GitHub.RepositorySettings",
  RepositorySettingsProps,
  RepositorySettingsProps
>;

const RepositorySettings = Resource<RepositorySettingsResource>(
  "MasseaterDev.GitHub.RepositorySettings",
  { defaultRemovalPolicy: "retain" },
);

const diffSettings = ({
  news,
}: Readonly<{ news: Input<RepositorySettingsProps> }>): Effect.Effect<Diff | undefined> => {
  if (!isResolved(news)) {
    return Effect.undefined;
  }
  if (Option.isSome(Option.fromNullishOr(news.labels)) || news.pages === true) {
    return Effect.succeed({ action: "update" });
  }
  return Effect.undefined;
};

/** @hime5 repositories.github-repository-settings.settings-provider */
export const settingsProvider = succeed(RepositorySettings, {
  diff: diffSettings,
  reconcile: Effect.fn(function* reconcile({ news }) {
    yield* updateRepository(news);
    return news;
  }),
  delete: () => Effect.void,
});

/** @hime5 repositories.github-repository-settings.codex-plugin */
const CODEX_PLUGIN = 1_197_915_304;

/** @hime5 repositories.github-repository-settings.actions-pull-request-repositories */
const ACTIONS_PULL_REQUEST_REPOSITORIES: ReadonlySet<number> = new Set([CODEX_PLUGIN]);

/** @hime5 repositories.github-repository-settings.masseater-dev */
const MASSEATER_DEV = 1_411_948_414;

/** @hime5 repositories.github-repository-settings.issue-repositories */
const ISSUE_REPOSITORIES: ReadonlySet<number> = new Set([MASSEATER_DEV]);

/** @hime5 repositories.github-repository-settings.issue-labels */
export const ISSUE_LABELS: readonly RepositoryLabel[] = [
  {
    name: "project",
    color: "7381f7",
    description: "まだ存在しない新しいアプリ・サービス・独立ツールをゼロから作る",
  },
  {
    name: "bug",
    color: "d73a4a",
    description: "落ちる・誤動作する・誤判定する・権限や情報が漏れる欠陥を正す",
  },
  {
    name: "feature",
    color: "0075ca",
    description: "既存のプロダクト・ツールに新しい画面・API・コマンド・設定項目を足す",
  },
  {
    name: "improve",
    color: "0e8a16",
    description: "機能は増やさず、速度・費用・精度・使い勝手など外から測れる品質を上げる",
  },
  {
    name: "refactor",
    color: "6e7781",
    description: "外から見える機能は変えず、重複統合・不要物撤去・移設・検査強制で内部を整える",
  },
];

/** @hime5 repositories.github-repository-settings.public-actions-policy */
export const PUBLIC_ACTIONS_POLICY: ActionsPolicy = {
  allowedActions: "all",
  shaPinningRequired: false,
  workflowToken: "read",
  forkApproval: "first_time_contributors",
};

const actionsOf = (repository: ManagedRepository): Readonly<{ actions?: ActionsPolicy }> => {
  if (repository.private) {
    return {};
  }
  return { actions: PUBLIC_ACTIONS_POLICY };
};

const labelsOf = (
  repository: ManagedRepository,
): Readonly<{ labels?: readonly RepositoryLabel[] }> => {
  if (!ISSUE_REPOSITORIES.has(repository.id)) {
    return {};
  }
  return { labels: ISSUE_LABELS };
};

export const settingsPropsOf = (
  repository: ManagedRepository,
): Omit<RepositorySettingsProps, "name"> => ({
  owner: OWNER,
  allowUpdateBranch: true,
  squashMergeCommitTitle: "PR_TITLE",
  secretScanning: !repository.private,
  actionsCreatePullRequests: ACTIONS_PULL_REQUEST_REPOSITORIES.has(repository.id),
  collaboratorPullRequests: !repository.private,
  vulnerabilityReporting: !repository.private,
  issues: ISSUE_REPOSITORIES.has(repository.id),
  ...actionsOf(repository),
  ...labelsOf(repository),
});

const pagesOf = (target: Target): Readonly<{ pages?: true }> => {
  if (!isServedByPages(target)) {
    return {};
  }
  return { pages: true };
};

export const settingsOf = (
  target: Target,
  name: Input<string>,
): Effect.Effect<RepositorySettingsResource, never, Provider<RepositorySettingsResource>> =>
  RepositorySettings(`RepositorySettings${target.repository.id}`, {
    name,
    ...settingsPropsOf(target.repository),
    ...pagesOf(target),
  });

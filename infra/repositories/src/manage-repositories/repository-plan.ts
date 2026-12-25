import type { RepositoryProps } from "@alchemy.run/github";
import { Array as Arr, Option, pipe } from "effect";

import { OWNER } from "./github-repositories.ts";
import type { ManagedRepository } from "./github-repositories.ts";

/** @hime5 repositories.repository-plan.merge-policy */
export const MERGE_POLICY = {
  allowSquashMerge: true,
  allowMergeCommit: false,
  allowRebaseMerge: false,
  deleteBranchOnMerge: true,
} as const satisfies Partial<RepositoryProps>;

/** @hime5 repositories.repository-plan.public-policy */
export const PUBLIC_POLICY = {
  ...MERGE_POLICY,
  allowAutoMerge: true,
  defaultBranch: "main",
  hasProjects: true,
  hasDiscussions: false,
} as const satisfies Partial<RepositoryProps>;

/** @hime5 repositories.repository-plan.profiles */
export type Profiles = Readonly<Record<string, Pick<RepositoryProps, "description" | "homepage">>>;

/** @hime5 repositories.repository-plan.plan */
export type Plan = Readonly<{
  publishes: ReadonlySet<number>;
  archives: ReadonlySet<number>;
  renames: ReadonlyMap<number, string>;
  profiles: Profiles;
  wikis: ReadonlySet<number>;
}>;

/** @hime5 repositories.repository-plan.target */
export type Target = Readonly<{
  id: string;
  name: string;
  props: Partial<RepositoryProps>;
  archiving: boolean;
  repository: ManagedRepository;
  listed: ManagedRepository;
}>;

const isArchiving = (plan: Plan, repository: ManagedRepository): boolean =>
  plan.archives.has(repository.id);

const isPublic = (plan: Plan, repository: ManagedRepository): boolean =>
  !repository.private || plan.publishes.has(repository.id);

const policyOf = (plan: Plan, repository: ManagedRepository): Partial<RepositoryProps> => {
  if (isArchiving(plan, repository)) {
    return { archived: true };
  }
  if (!isPublic(plan, repository)) {
    return MERGE_POLICY;
  }
  return {
    ...PUBLIC_POLICY,
    visibility: "public",
    hasWiki: plan.wikis.has(repository.id),
    ...plan.profiles[repository.name],
  };
};

const renamed = (plan: Plan, repository: ManagedRepository): ManagedRepository => ({
  ...repository,
  name: pipe(
    Option.fromNullishOr(plan.renames.get(repository.id)),
    Option.getOrElse(() => repository.name),
  ),
});

const targetOf =
  (plan: Plan) =>
  (listed: ManagedRepository): Target => {
    const repository = renamed(plan, listed);
    return {
      id: `Repository${String(repository.id)}`,
      name: repository.name,
      props: policyOf(plan, repository),
      archiving: isArchiving(plan, repository),
      repository: { ...repository, private: !isPublic(plan, repository) },
      listed,
    };
  };

export const targetsOf = (plan: Plan, managed: readonly ManagedRepository[]): readonly Target[] =>
  pipe(managed, Arr.map(targetOf(plan)));

export const isProtected = (target: Target): boolean =>
  !target.archiving && !target.repository.private;

export const isServedByPages = ({ name, props }: Pick<Target, "name" | "props">): boolean =>
  props.homepage === `https://${OWNER}.github.io/${name}/`;

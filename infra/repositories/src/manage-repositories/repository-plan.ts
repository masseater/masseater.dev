import type { RepositoryProps } from "@alchemy.run/github";
import { Array as Arr, pipe } from "effect";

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
} as const satisfies Partial<RepositoryProps>;

/** @hime5 repositories.repository-plan.profiles */
export type Profiles = Readonly<Record<string, Pick<RepositoryProps, "description" | "homepage">>>;

/** @hime5 repositories.repository-plan.plan */
export type Plan = Readonly<{
  publishes: ReadonlySet<number>;
  archives: ReadonlySet<number>;
  profiles: Profiles;
}>;

/** @hime5 repositories.repository-plan.target */
export type Target = Readonly<{ id: string; name: string; props: Partial<RepositoryProps> }>;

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
  return { ...PUBLIC_POLICY, visibility: "public", ...plan.profiles[repository.name] };
};

export const targetsOf = (plan: Plan, managed: readonly ManagedRepository[]): readonly Target[] =>
  pipe(
    managed,
    Arr.map((repository) => ({
      id: `Repository${String(repository.id)}`,
      name: repository.name,
      props: policyOf(plan, repository),
    })),
  );

export const activeOf = (
  plan: Plan,
  managed: readonly ManagedRepository[],
): readonly ManagedRepository[] =>
  pipe(
    managed,
    Arr.filter((repository) => !isArchiving(plan, repository)),
  );

export const protectedOf = (
  plan: Plan,
  managed: readonly ManagedRepository[],
): readonly ManagedRepository[] =>
  pipe(
    activeOf(plan, managed),
    Arr.filter((repository) => !repository.private),
  );

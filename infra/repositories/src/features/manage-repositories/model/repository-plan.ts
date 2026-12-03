import type { RepositoryProps } from "@alchemy.run/github";
import { Array as Arr, pipe } from "effect";

import type { ManagedRepository } from "./github-repositories.ts";

export const MERGE_POLICY = {
  allowSquashMerge: true,
  allowMergeCommit: false,
  allowRebaseMerge: false,
  deleteBranchOnMerge: true,
} as const satisfies Partial<RepositoryProps>;

export const PUBLIC_POLICY = {
  ...MERGE_POLICY,
  allowAutoMerge: true,
} as const satisfies Partial<RepositoryProps>;

export type Profiles = Readonly<Record<string, Pick<RepositoryProps, "description" | "homepage">>>;

export type Plan = Readonly<{
  publishes: ReadonlySet<number>;
  archives: ReadonlySet<string>;
  profiles: Profiles;
  creates: readonly string[];
}>;

export type Target = Readonly<{ id: string; name: string; props: Partial<RepositoryProps> }>;

const isArchiving = (plan: Plan, repository: ManagedRepository): boolean =>
  plan.archives.has(repository.name);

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

const isManaged = (managed: readonly ManagedRepository[], name: string): boolean =>
  pipe(
    managed,
    Arr.some((repository) => repository.name === name),
  );

export const targetsOf = (plan: Plan, managed: readonly ManagedRepository[]): readonly Target[] => [
  ...pipe(
    managed,
    Arr.map((repository) => ({
      id: `Repository${String(repository.id)}`,
      name: repository.name,
      props: policyOf(plan, repository),
    })),
  ),
  ...pipe(
    plan.creates,
    Arr.filter((name) => !isManaged(managed, name)),
    Arr.map((name) => ({
      id: `Create${name}`,
      name,
      props: { ...PUBLIC_POLICY, ...plan.profiles[name] },
    })),
  ),
];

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

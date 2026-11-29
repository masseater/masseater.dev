import { providers as cloudflareProviders, state } from "@alchemy.run/cloudflare";
import { Repository, Ruleset, providers as gitHubProviders } from "@alchemy.run/github";
import type { RepositoryProps, RulesetProps } from "@alchemy.run/github";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Array as Arr, Effect, Layer, Record as Rec, pipe } from "effect";
import type { ConfigError } from "effect/Config";

import {
  OWNER,
  hasUpToDateWorkflow,
  repositories,
  settingsOf,
  settingsProvider,
} from "./src/features/manage-repositories/index.ts";
import type { ManagedRepository } from "./src/features/manage-repositories/index.ts";

const GITHUB_ACTIONS_APP_ID = 15_368;

const MERGE_POLICY = {
  allowSquashMerge: true,
  allowMergeCommit: false,
  allowRebaseMerge: false,
  deleteBranchOnMerge: true,
} as const satisfies Partial<RepositoryProps>;

const PUBLIC_POLICY = {
  ...MERGE_POLICY,
  allowAutoMerge: true,
} as const satisfies Partial<RepositoryProps>;

const PUBLIC_PROFILES: Readonly<Record<string, Pick<RepositoryProps, "description" | "homepage">>> =
  {
    "masseater.dev": {
      description: "Portfolio at https://masseater.dev",
      homepage: "https://masseater.dev",
    },
    "typescript-template": {
      description:
        "Cloudflare で動く TypeScript の Web アプリを、検査・CI・デプロイ・AI エージェントの決まりがそろった状態から始めるテンプレート",
    },
    mirucord: {
      description:
        "Read-only Discord MCP server with semantic search, hosted on Cloudflare. Self-hostable.",
      homepage: "https://mirucord.masseater.dev",
    },
    konomi: {
      description:
        "見た動画・聴いた曲・高評価を自分の Cloudflare に集め、AI が MCP で読めるようにする",
      homepage: "https://konomi.masseater.dev",
    },
    "ai-produced": {
      description: "AI がボカロPと同じ工程を踏んで曲を作れるかを確かめる実験",
    },
    "cc-jev-teacher": {
      description:
        "Claude Code plugin: TypeSafe-judged hooks that make Claude finish the job before it reports",
    },
    skills: {
      description: "masseater's shared agent skills, installed with the skills CLI",
    },
    "homebrew-tap": {
      description: "Homebrew tap for masseater's tools",
    },
  };

type Visibility = "public" | "private";

const CREATES: Readonly<Record<string, Visibility>> = { references: "private" };

const createPolicyOf = (name: string, visibility: Visibility): Partial<RepositoryProps> => {
  if (visibility === "private") {
    return { ...MERGE_POLICY, visibility };
  }
  return { ...PUBLIC_POLICY, ...PUBLIC_PROFILES[name], visibility };
};

const ARCHIVES: ReadonlySet<string> = new Set([
  "aredoko",
  "cdmm",
  "decision-experiments",
  "lint-kit",
  "measure-everything",
  "medley-database",
  "msa",
  "mst-ja-decision-bench",
  "oxlint-typed-rules",
  "rpp-kit",
  "sts2-mods",
  "thumb-mosaic",
]);

const isArchiving = (repository: ManagedRepository): boolean => ARCHIVES.has(repository.name);

const policyOf = (repository: ManagedRepository): Partial<RepositoryProps> => {
  if (isArchiving(repository)) {
    return { archived: true };
  }
  if (repository.private) {
    return MERGE_POLICY;
  }
  return { ...PUBLIC_POLICY, ...PUBLIC_PROFILES[repository.name] };
};

const rulesOf = (
  upToDate: boolean,
): Pick<RulesetProps, "deletion" | "nonFastForward" | "requiredStatusChecks"> => {
  const protection = { deletion: true, nonFastForward: true };
  if (!upToDate) {
    return protection;
  }
  return {
    ...protection,
    requiredStatusChecks: {
      checks: [{ context: "up-to-date", integrationId: GITHUB_ACTIONS_APP_ID }],
      strictRequiredStatusChecksPolicy: false,
    },
  };
};

type Target = Readonly<{ id: string; name: string; props: Partial<RepositoryProps> }>;

const targetsOf = (managed: readonly ManagedRepository[]): readonly Target[] => [
  ...pipe(
    managed,
    Arr.map((repository) => ({
      id: `Repository${repository.id}`,
      name: repository.name,
      props: policyOf(repository),
    })),
  ),
  ...pipe(
    Rec.toEntries(CREATES),
    Arr.filter(
      ([name]) =>
        !pipe(
          managed,
          Arr.some((repository) => repository.name === name),
        ),
    ),
    Arr.map(([name, visibility]) => ({
      id: `Create${name}`,
      name,
      props: createPolicyOf(name, visibility),
    })),
  ),
];

const github: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  "masseater-dev-github",
  {
    providers: Layer.mergeAll(cloudflareProviders(), gitHubProviders(), settingsProvider),
    state: state(),
  },
  Effect.gen(function* stack() {
    const managed = yield* repositories;
    yield* Effect.forEach(
      targetsOf(managed),
      (target) => Repository(target.id, { owner: OWNER, name: target.name, ...target.props }),
      { concurrency: 1 },
    );
    const active = pipe(
      managed,
      Arr.filter((repository) => !isArchiving(repository)),
    );
    yield* Effect.forEach(active, settingsOf, { concurrency: 1 });
    yield* pipe(
      active,
      Arr.filter((repository) => !repository.private),
      (items) =>
        Effect.forEach(
          items,
          (repository) =>
            hasUpToDateWorkflow(repository).pipe(
              Effect.flatMap((upToDate) =>
                Ruleset(`Ruleset${repository.id}`, {
                  owner: OWNER,
                  repository: repository.name,
                  name: "protect default branch",
                  conditions: { include: ["~DEFAULT_BRANCH"] },
                  ...rulesOf(upToDate),
                }).pipe(adopt(true)),
              ),
            ),
          { concurrency: 1 },
        ),
    );
    return { repositories: managed.length };
  }),
);

export default github;

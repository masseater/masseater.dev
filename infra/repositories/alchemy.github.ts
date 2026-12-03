import { providers as cloudflareProviders, state } from "@alchemy.run/cloudflare";
import { Repository, Ruleset, providers as gitHubProviders } from "@alchemy.run/github";
import type { RepositoryProps, RulesetProps } from "@alchemy.run/github";
import { Stack } from "alchemy";
import type { CompiledStack } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Array as Arr, Effect, Layer, pipe } from "effect";
import type { ConfigError } from "effect/Config";

import {
  OWNER,
  hasUpToDateWorkflow,
  repositories,
  settingsOf,
  settingsProvider,
  unarchive,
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
    skills: {
      description: "masseater's shared agent skills, installed with the skills CLI",
    },
    "homebrew-tap": {
      description: "Homebrew tap for masseater's tools",
    },
    yogoto: {
      description:
        "曲をリンクやファイルから取り込み、BS-RoFormer でステムに分け、MCP で配るデスクトップの曲管理",
    },
    shirushi: {
      description:
        "参考の曲や動画を再生し、好き嫌いの範囲に印を付けて MCP で創作 AI に渡すデスクトップアプリ",
    },
    yohaku: {
      description: "Claude Code と一緒に小説を書き、推敲するデスクトップアプリ",
    },
    yakusu: {
      description: "PLaMo 3 Translate で手元の PC だけで翻訳するデスクトップアプリ",
    },
    fushi: {
      description:
        "曲のコード進行やミックスの癖を見つけ、i68 のスタイル規則にするデスクトップアプリ",
    },
  };

const CREATES: readonly string[] = [];

const YOGOTO_ID = 1_481_248_095;
const SHIRUSHI_ID = 1_481_248_166;
const YOHAKU_ID = 1_481_248_224;
const YAKUSU_ID = 1_481_248_295;
const FUSHI_ID = 1_481_570_975;

const PUBLISHES: ReadonlySet<number> = new Set([
  YOGOTO_ID,
  SHIRUSHI_ID,
  YOHAKU_ID,
  YAKUSU_ID,
  FUSHI_ID,
]);

const isPublic = (repository: ManagedRepository): boolean =>
  !repository.private || PUBLISHES.has(repository.id);

const ARCHIVES: ReadonlySet<string> = new Set([
  "cc-jev-teacher",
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
  "typescript-template",
]);

const AREDOKO_ID = 1_432_805_145;

const UNARCHIVES: ReadonlySet<number> = new Set([AREDOKO_ID]);

const isArchiving = (repository: ManagedRepository): boolean => ARCHIVES.has(repository.name);

const policyOf = (repository: ManagedRepository): Partial<RepositoryProps> => {
  if (isArchiving(repository)) {
    return { archived: true };
  }
  if (!isPublic(repository)) {
    return MERGE_POLICY;
  }
  return { ...PUBLIC_POLICY, visibility: "public", ...PUBLIC_PROFILES[repository.name] };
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
    CREATES,
    Arr.filter(
      (name) =>
        !pipe(
          managed,
          Arr.some((repository) => repository.name === name),
        ),
    ),
    Arr.map((name) => ({
      id: `Create${name}`,
      name,
      props: { ...PUBLIC_POLICY, ...PUBLIC_PROFILES[name] },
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
    yield* unarchive(UNARCHIVES);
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

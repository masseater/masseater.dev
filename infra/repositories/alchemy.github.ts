import { providers as cloudflareProviders, state } from "@alchemy.run/cloudflare";
import { Repository, Ruleset, providers as gitHubProviders } from "@alchemy.run/github";
import type {
  Providers as GitHubProviders,
  Repository as RepositoryResource,
  RulesetProps,
} from "@alchemy.run/github";
import { PUBLISHES } from "@masseater.dev/exposure-protocol/public-repository";
import { Stack } from "alchemy";
import type { CompiledStack, Input, Provider } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { map as mapOutput } from "alchemy/Output";
import { Array as Arr, Effect, Layer, pipe } from "effect";
import type { ConfigError } from "effect/Config";

import { ARCHIVES } from "./src/config/index.ts";
import {
  OWNER,
  isProtected,
  repositories,
  settingsOf,
  settingsProvider,
  targetsOf,
  unarchive,
  workflowFilesOf,
} from "./src/manage-repositories/index.ts";
import type {
  Plan,
  Profiles,
  RepositorySettingsResource,
  Target,
} from "./src/manage-repositories/index.ts";

/** @hime5 repositories.alchemy.github.github-actions-app-id */
const GITHUB_ACTIONS_APP_ID = 15_368;

/** @hime5 repositories.alchemy.github.reusable-workflows-repository */
const REUSABLE_WORKFLOWS_REPOSITORY = "ecosystems";

/** @hime5 repositories.alchemy.github.public-profiles */
const PUBLIC_PROFILES: Profiles = {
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
      "曲のコード進行やミックスの癖を見つけ、fumx lint のスタイル規則にするデスクトップアプリ",
  },
  aredoko: {
    description: "Unityエディタ内でアセットを見た目・自然言語で探す検索拡張",
  },
  zenn: {
    description: "Zenn で公開している masseater の記事と本",
  },
};

/** @hime5 repositories.alchemy.github.sts2-mods-id */
const STS2_MODS_ID = 1_397_143_705;

/** @hime5 repositories.alchemy.github.unarchives */
const UNARCHIVES: ReadonlySet<number> = new Set<number>([STS2_MODS_ID]);

/** @hime5 repositories.alchemy.github.workflows-directory */
const WORKFLOWS_DIRECTORY = ".github/workflows";

/** @hime5 repositories.alchemy.github.required-workflows */
const REQUIRED_WORKFLOWS = ["up-to-date", "verify-renovate"] as const;

const contextOf = (repository: string, workflow: string): string => {
  if (repository === REUSABLE_WORKFLOWS_REPOSITORY) {
    return workflow;
  }
  return `${workflow} / ${workflow}`;
};

const rulesOf = (
  name: string,
  workflows: ReadonlySet<string>,
): Pick<RulesetProps, "deletion" | "nonFastForward" | "requiredStatusChecks"> => {
  const protection = { deletion: true, nonFastForward: true };
  const checks = pipe(
    REQUIRED_WORKFLOWS,
    Arr.filter((workflow) => workflows.has(`${WORKFLOWS_DIRECTORY}/${workflow}.yml`)),
    Arr.map((workflow) => ({
      context: contextOf(name, workflow),
      integrationId: GITHUB_ACTIONS_APP_ID,
    })),
  );
  if (!Arr.isReadonlyArrayNonEmpty(checks)) {
    return protection;
  }
  return {
    ...protection,
    requiredStatusChecks: { checks, strictRequiredStatusChecksPolicy: false },
  };
};

const protect = (
  target: Target,
  name: Input<string>,
): Effect.Effect<unknown, never, GitHubProviders> =>
  workflowFilesOf(target.repository).pipe(
    Effect.flatMap((workflows) =>
      Ruleset(`Ruleset${target.repository.id}`, {
        owner: OWNER,
        repository: name,
        name: "protect default branch",
        conditions: { include: ["~DEFAULT_BRANCH"] },
        ...rulesOf(target.name, workflows),
      }).pipe(adopt(true)),
    ),
  );

const configure = (
  target: Target,
  declared: RepositoryResource,
): Effect.Effect<unknown, never, GitHubProviders | Provider<RepositorySettingsResource>> => {
  if (target.archiving) {
    return Effect.void;
  }
  const name = mapOutput(declared.fullName, () => target.name);
  const settings = settingsOf(target.repository, name);
  if (!isProtected(target)) {
    return settings;
  }
  return Effect.andThen(settings, protect(target, name));
};

/** @hime5 repositories.alchemy.github.plan */
const PLAN: Plan = {
  publishes: PUBLISHES,
  archives: ARCHIVES,
  profiles: PUBLIC_PROFILES,
};

/** @hime5 repositories.alchemy.github.state-observability */
const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 repositories.alchemy.github.github */
const github: Effect.Effect<CompiledStack, ConfigError> & Readonly<{ stackName: string }> = Stack(
  "masseater-dev-github",
  {
    providers: Layer.mergeAll(cloudflareProviders(), gitHubProviders(), settingsProvider),
    state: state({ observability: STATE_OBSERVABILITY }),
  },
  Effect.gen(function* stack() {
    yield* unarchive(UNARCHIVES);
    const managed = yield* repositories;
    yield* Effect.forEach(
      targetsOf(PLAN, managed),
      (target) =>
        Repository(target.id, { owner: OWNER, name: target.name, ...target.props }).pipe(
          Effect.flatMap((declared) => configure(target, declared)),
        ),
      { concurrency: 1, discard: true },
    );
    return { repositories: managed.length };
  }),
);

export default github;

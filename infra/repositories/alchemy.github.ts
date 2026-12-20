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

import { ARCHIVES, PREFIX, requireAppPrefix } from "./src/config/index.ts";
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
  "ai-produced": {
    description: "AI がボカロPと同じ工程を踏んで曲を作れるかを確かめる実験",
  },
  skills: {
    description: "masseater's shared agent skills, installed with the skills CLI",
  },
  "oxlint-typed-rules": {
    description:
      "Lets oxlint JS plugin rules read TypeScript 7 type information, and runs type-aware ESLint rules on oxlint alone",
  },
  "oxlint-plugin-decision": {
    description:
      "An oxlint JS plugin that checks code against plain-English rules answered by decision models",
  },
  sts2: {
    description: "Slay the Spire 2 の Mod と、エージェントがゲームを操作して観察する MCP",
  },
  "pod-rattle": {
    description: "紐で吊った殻がぶつかる音を物理演算とモーダル合成で鳴らす、VST3 と CLAP のシンセ",
  },
  "seikin-dance": {
    description: "セイキンダンスの元動画から、ダンスのページ用の動画と姿勢データを作るツール",
  },
  plover: {
    description: "Cloudflare Workers で動かす Effect UI のフルスタックアプリの土台",
  },
  labs: {
    description: "React を使わない小さな実験ページ集",
  },
  sashi: {
    description: "欲しいものの代わりになる参照を集めて公開する棚",
  },
  mosaic: {
    description: "キャラクターごとの動画サムネイルで作るモザイクアートのサイト",
  },
  "decision-bench": {
    description: "日本語の判定モデルを同じ問題で採点して比べるベンチマーク",
  },
  "ocr-decide": {
    description: "OCR と判定モデルで、請求書やレシートの項目を読み取る",
  },
  "med-db": {
    description: "ニコニコのメドレーやコラボで使われた曲と動画のデータベース",
  },
  portfolio: {
    description: "masseater.dev のサイト。ブログ、Slog、プロジェクト一覧",
    homepage: "https://masseater.dev",
  },
  "ai-produced-site": {
    description: "AI がコードだけで作った曲をブラウザで再生するサイト",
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
  vpa: {
    description:
      "Tools for the vite.config.ts of a Vite+ repository, each set by one key and run as a task: commitlint, textlint, fallow, attw and more",
  },
  y8: {
    description:
      "Markdown linter in Rust that matches markdownlint's built-in rules, with rules also written in TypeScript",
  },
  fu4: {
    description:
      "GitHub Actions linter in Rust with the checks of actionlint and zizmor and rules written in TypeScript",
  },
  wism: {
    description:
      "Structure linter for TypeScript, Rust and Markdown that checks directory kinds, module trees and import rules",
  },
  h56m: {
    description:
      "Secret scanner in Rust that searches Git history, staged changes and any text with Betterleaks-format rules",
  },
  hime5: {
    description:
      "Names the concepts of TypeScript constants and types with JSDoc tags and keeps each concept defined in one place",
  },
  msch: {
    description:
      "Picks the tools and rules of masseater's repositories and hands their settings and tasks to vite.config.ts",
  },
  fumx: {
    description:
      "The .fumx text music format: reader, MIDI and Ableton Live Set conversion, language server and music linter",
  },
};

/** @hime5 repositories.alchemy.github.unarchives */
const UNARCHIVES: ReadonlySet<number> = new Set<number>();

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
  `${PREFIX}github`,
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
    yield* requireAppPrefix;
    return { repositories: managed.length };
  }),
);

export default github;

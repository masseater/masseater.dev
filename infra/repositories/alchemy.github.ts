import { providers as cloudflareProviders, state } from "@alchemy.run/cloudflare";
import { Repository, Ruleset, Variable, providers as gitHubProviders } from "@alchemy.run/github";
import type {
  Providers as GitHubProviders,
  Repository as RepositoryResource,
  RulesetProps,
} from "@alchemy.run/github";
import { publishingRepositories } from "@masseater.dev/exposure-protocol/public-repository";
import { RemovalPolicy, Stack } from "alchemy";
import type { CompiledStack, Input, Provider } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { map as mapOutput } from "alchemy/Output";
import { Array as Arr, Effect, Layer, Record as Rec, pipe } from "effect";
import type { ConfigError } from "effect/Config";

import {
  ARCHIVES,
  HIDES,
  PREFIX,
  RENAMES,
  REQUIRED_WORKFLOWS,
  WIKIS,
  requireAppPrefix,
  reusedContextOf,
} from "./src/config/index.ts";
import {
  OWNER,
  hide,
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
    description:
      "The Cloudflare account, the GitHub settings and the shared services behind https://masseater.dev, with the sloppedia encyclopedia",
    homepage: "https://masseater.dev/sloppedia/",
  },
  ecosystems: {
    description:
      "The libraries and small tools that masseater's repositories share, published to npm under @r_masseater",
  },
  mirucord: {
    description:
      "Read-only Discord MCP server with semantic search, hosted on Cloudflare. Self-hostable.",
    homepage: "https://mirucord.masseater.dev",
  },
  pelgorna: {
    description:
      "An experiment on whether an AI can make a song by following the same steps as a Vocaloid producer",
  },
  "agent-plugins": {
    description:
      "masseater's agent plugins for Claude Code and Antigravity, and the npm packages for writing plugins and working with AI agents",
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
    description:
      "Slay the Spire 2 mods, and an MCP server that lets agents play the game and observe it",
  },
  "pod-rattle": {
    description:
      "A VST3 and CLAP synth that plays the sound of shells on strings knocking together, from physics simulation and modal synthesis",
    homepage: "https://masseater.dev/pod-rattle/",
  },
  "seikin-dance": {
    description:
      "A catalog of expression techniques recreated with Seikin Dance, and the tools that make its video and pose data",
    homepage: "https://masseater.dev/seikin-techniques/",
  },
  plover: {
    description: "A foundation for full-stack Effect UI apps that run on Cloudflare Workers",
  },
  labs: {
    description: "A collection of small experiment pages that do not use React",
  },
  sashi: {
    description: "A public shelf of references that stand in for things I want",
    homepage: "https://masseater.dev/sashi/",
  },
  mosaic: {
    description: "A site for mosaic art built from the video thumbnails of each character",
    homepage: "https://masseater.dev/mosaic/",
  },
  "decision-bench": {
    description:
      "A benchmark that scores Japanese decision models on the same problems and compares them",
    homepage: "https://masseater.dev/decision-bench/",
  },
  "ocr-decide": {
    description: "Reads the fields of invoices and receipts with OCR and a decision model",
    homepage: "https://masseater.dev/ocr-decide/",
  },
  "med-db": {
    description: "A database of the songs and videos used in Niconico medleys and collaborations",
    homepage: "https://med-db.masseater.dev",
  },
  "rpp-kit": {
    description:
      "Reads REAPER project files (.rpp) as typed TypeScript modules, with a Vite plugin and a demo site",
    homepage: "https://masseater.dev/rpp-kit/",
  },
  "fallow-wind": {
    description:
      "A single-player hunting game that runs in the browser with WebGPU and makes everything from code",
    homepage: "https://masseater.dev/fallow-wind/",
  },
  orvelka: {
    description:
      "A 2-on-2 3D mech action game that runs in the browser with WebGPU and makes every shape, motion and sound from code",
    homepage: "https://masseater.github.io/orvelka/",
  },
  garvendo: {
    description:
      "A one-on-one 2D fighting game for the browser where two convicts share one chain and a pull drags whoever has lost their footing",
    homepage: "https://masseater.github.io/garvendo/",
  },
  ilvanter: {
    description:
      "A turn-based tactics game for the browser about choosing what to carry home ahead of a petrifying tide, with every picture and sound made from code",
    homepage: "https://masseater.github.io/ilvanter/",
  },
  dombalda: {
    description:
      "A 3-on-3 MOBA for the browser where plastic food samples fight the computer over a two-soup hot pot, alone or with friends linked browser to browser, with every picture and sound made from code",
    homepage: "https://masseater.github.io/dombalda/",
  },
  hajimemashite: {
    description:
      "A short film and the Rust program that computes every picture and sound in it, without crates, images, samples or fonts",
  },
  kolvenda: {
    description: "Music videos for songs written by Claude, most of them drawn live in the browser",
  },
  portfolio: {
    description: "The masseater.dev site: blog, Slog and the list of projects",
    homepage: "https://masseater.dev",
  },
  zenn: {
    description: "masseater's articles and books published on Zenn",
    homepage: "https://zenn.dev/masseater",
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
      "Structure linter for TypeScript and Rust that checks module trees, entry files, import rules and how near code sits to its users",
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
  "schema-bindings": {
    description:
      "Writes Rust and C# types from Effect Schema definitions and checks that they match",
  },
  "effect-three": {
    description:
      "Implements three.js in Effect 4 with WebGPU and WebGL2 backends and upstream parity tests",
  },
  nicovault: {
    description:
      "A browser extension that saves Niconico videos to one local pool in a click and sorts them with filters and decision models",
  },
  kiridashi: {
    description:
      "A local studio that turns long videos into per-character dialogue transcripts and clips, with each GPU stage run on the PC or on Google Colab",
  },
  fumx: {
    description:
      "The .fumx text music format: reader, MIDI and Ableton Live Set conversion, language server and music linter",
  },
};

/** @hime5 repositories.alchemy.github.retiring-private-id */
const RETIRING_PRIVATE_ID = 1_478_157_433;

/** @hime5 repositories.alchemy.github.unarchives */
const UNARCHIVES: ReadonlySet<number> = new Set([RETIRING_PRIVATE_ID]);

/** @hime5 repositories.alchemy.github.workflows-directory */
const WORKFLOWS_DIRECTORY = ".github/workflows";

const contextOf = (repository: string, workflow: string): string => {
  if (repository === REUSABLE_WORKFLOWS_REPOSITORY) {
    return workflow;
  }
  return reusedContextOf(workflow);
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
): Effect.Effect<Ruleset, never, GitHubProviders> =>
  workflowFilesOf(target.listed).pipe(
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
): Effect.Effect<void, never, GitHubProviders | Provider<RepositorySettingsResource>> => {
  if (target.archiving) {
    return Effect.void;
  }
  const name = mapOutput(declared.fullName, () => target.name);
  const settings = settingsOf(target, name);
  if (!isProtected(target)) {
    return settings.pipe(Effect.asVoid);
  }
  return settings.pipe(Effect.andThen(protect(target, name)), Effect.asVoid);
};

/** @hime5 repositories.alchemy.github.plan */
const PLAN: Plan = {
  publishes: publishingRepositories(),
  archives: ARCHIVES,
  renames: RENAMES,
  profiles: PUBLIC_PROFILES,
  wikis: WIKIS,
};

/** @hime5 repositories.alchemy.github.mirucord-variables */
const MIRUCORD_VARIABLES = {
  DISCORD_CLIENT_ID: "1558128136074436700",
  MAX_GUILDS: "80",
} as const;

/** @hime5 repositories.alchemy.github.variables */
const variables = Effect.forEach(
  Rec.toEntries(MIRUCORD_VARIABLES),
  ([name, value]) =>
    Variable(`Mirucord${name}`, { owner: OWNER, repository: "mirucord", name, value }).pipe(
      adopt(true),
      RemovalPolicy.retain(),
    ),
  { concurrency: 1, discard: true },
);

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
    yield* hide(HIDES);
    const managed = yield* repositories;
    yield* Effect.forEach(
      targetsOf(PLAN, managed),
      (target) =>
        Repository(target.id, { owner: OWNER, name: target.name, ...target.props }).pipe(
          Effect.flatMap((declared) => configure(target, declared)),
        ),
      { concurrency: 1, discard: true },
    );
    yield* variables;
    yield* requireAppPrefix;
    return { repositories: managed.length };
  }),
);

export default github;

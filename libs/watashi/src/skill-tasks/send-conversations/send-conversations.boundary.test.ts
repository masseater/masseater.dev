import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import {
  Array as Arr,
  Config,
  ConfigProvider,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Schema,
  pipe,
} from "effect";

import { settings } from "#/config/settings.ts";

/** @hime5 watashi.skill-tasks.send-conversations.marketplace */
const MARKETPLACE = "masseater-dev";

/** @hime5 watashi.skill-tasks.send-conversations.plugin */
const PLUGIN = "watashi@masseater-dev";

/** @hime5 watashi.skill-tasks.send-conversations.github-source */
const GITHUB_SOURCE = { source: "github", repo: "masseater/masseater.dev" };

/** @hime5 watashi.skill-tasks.send-conversations.token-variables */
const TOKEN_VARIABLES = ["MCP_ACCESS_CLIENT_ID", "MCP_ACCESS_CLIENT_SECRET"];

/** @hime5 watashi.skill-tasks.send-conversations.test-home */
const TEST_HOME = { HOME: "/home/test" };

/** @hime5 watashi.skill-tasks.send-conversations.source */
const Source = Schema.Struct({ source: Schema.String, repo: Schema.optionalKey(Schema.String) });

/** @hime5 watashi.skill-tasks.send-conversations.marketplace-entry */
const MarketplaceEntry = Schema.Struct({ source: Source });

/** @hime5 watashi.skill-tasks.send-conversations.variables */
const Variables = Schema.Record(Schema.String, Schema.String);

/** @hime5 watashi.skill-tasks.send-conversations.plugins */
const Plugins = Schema.Record(Schema.String, Schema.Boolean);

/** @hime5 watashi.skill-tasks.send-conversations.marketplaces */
const Marketplaces = Schema.Record(Schema.String, MarketplaceEntry);

/** @hime5 watashi.skill-tasks.send-conversations.settings-shape */
const SettingsShape = Schema.Struct({
  env: Schema.optionalKey(Variables),
  enabledPlugins: Schema.optionalKey(Plugins),
  extraKnownMarketplaces: Schema.optionalKey(Marketplaces),
});

/** @hime5 watashi.skill-tasks.send-conversations.settings-file */
const SettingsFile = Schema.fromJsonString(SettingsShape);

type Settings = typeof SettingsShape.Type;

type VariableMap = typeof Variables.Type;

const decodeSettings = Schema.decodeUnknownOption(SettingsFile);

const providerOf = (env: VariableMap): ConfigProvider.ConfigProvider =>
  ConfigProvider.fromEnv({ env: { ...TEST_HOME, ...env } });

const sendsWith = (env: VariableMap): Effect.Effect<boolean> =>
  settings.pipe(
    Effect.map((read) => read.send),
    Effect.provideService(ConfigProvider.ConfigProvider, providerOf(env)),
    Effect.orElseSucceed(() => false),
  );

const knowsMarketplace = (file: Settings): boolean =>
  pipe(
    Option.fromNullishOr(file.extraKnownMarketplaces),
    Option.flatMap(Rec.get(MARKETPLACE)),
    Option.exists(
      (entry) =>
        entry.source.source === GITHUB_SOURCE.source && entry.source.repo === GITHUB_SOURCE.repo,
    ),
  );

const enablesPlugin = (file: Settings): boolean =>
  pipe(
    Option.fromNullishOr(file.enabledPlugins),
    Option.flatMap(Rec.get(PLUGIN)),
    Option.exists((enabled) => enabled),
  );

const commitsToken = (env: VariableMap): boolean =>
  pipe(
    TOKEN_VARIABLES,
    Arr.some((name) => Rec.has(env, name)),
  );

const gradeFile = Effect.fnUntraced(function* gradeFile(file: Settings) {
  const env = file.env ?? {};
  const sends = yield* sendsWith(env);
  const checks = [
    { problem: "marketplace not known", failed: !knowsMarketplace(file) },
    { problem: "plugin not enabled", failed: !enablesPlugin(file) },
    { problem: "sending stays off", failed: !sends },
    { problem: "service token committed", failed: commitsToken(env) },
  ];
  return pipe(
    checks,
    Arr.filter((check) => check.failed),
    Arr.map((check) => check.problem),
  );
});

const problemsOf = Effect.fnUntraced(function* gradeSolution(directory: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fs.readFileString(path.join(directory, ".claude", "settings.json"));
  return yield* Option.match(decodeSettings(text), {
    onNone: () => Effect.succeed(["settings.json is not a settings file"]),
    onSome: gradeFile,
  });
});

const solutionAt = Effect.fnUntraced(function* solutionAt(name: string) {
  const path = yield* Path.Path;
  return path.join(import.meta.dirname, "../../../tests/skills/send-conversations/fixtures", name);
});

/** @hime5 watashi.skill-tasks.send-conversations.stored-outcomes */
const STORED_OUTCOMES: Readonly<Record<string, readonly string[]>> = {
  correct: [],
  "wrong-no-opt-in": ["sending stays off"],
  "wrong-token-in-repo": ["service token committed"],
};

const gradeStored = Effect.fnUntraced(function* gradeStored(name: string) {
  const directory = yield* solutionAt(name);
  const problems = yield* problemsOf(directory);
  return [name, problems] as const;
});

/** @hime5 watashi.skill-tasks.send-conversations.candidate */
const candidate = Config.String("SKILL_TASK_SOLUTION").pipe(Config.option);

/** @hime5 watashi.skill-tasks.send-conversations.outcomes */
const outcomes = Effect.gen(function* gradeAll() {
  const given = yield* candidate;
  const path = yield* Path.Path;
  if (Option.isSome(given)) {
    const problems = yield* problemsOf(path.resolve(given.value));
    return { graded: { given: problems }, expected: { given: [] } };
  }
  const graded = yield* Effect.forEach(Rec.keys(STORED_OUTCOMES), gradeStored, {
    concurrency: "unbounded",
  });
  return { graded: Rec.fromEntries(graded), expected: STORED_OUTCOMES };
});

layer(nodeServices)("skill task: send-conversations", (it) => {
  it.effect("grades the given solution or the stored ones", () =>
    Effect.gen(function* checkOutcomes() {
      const { graded, expected } = yield* outcomes;

      expect(graded).toStrictEqual(expected);
    }),
  );
});

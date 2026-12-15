import { Array as Arr, Effect, FileSystem, String as Str } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { modelsIn } from "#/model-use/index.ts";

/** @hime5 workers-ai-check.used-models.ls-files */
const LS_FILES = [
  "ls-files",
  "-z",
  "--",
  ":(top)*.ts",
  ":(top)*.tsx",
  ":(top,exclude)*.test.ts",
  ":(top,exclude)*.test.tsx",
];

const modelsInRepository = Effect.fn("workersAi.usedModels")(function* modelsInRepository() {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const fs = yield* FileSystem.FileSystem;
  const listed = yield* spawner.string(ChildProcess.make("git", LS_FILES));
  const files = Arr.filter(Str.split(listed, "\0"), Str.isNonEmpty);
  const sources = yield* Effect.forEach(
    files,
    (file) => Effect.map(fs.readFileString(file), (source) => ({ file, source })),
    { concurrency: 16 },
  );
  return modelsIn(sources);
});

/** @internal */
export const usedModels = modelsInRepository;

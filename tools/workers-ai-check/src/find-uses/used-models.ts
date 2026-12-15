import { Array as Arr, Effect, FileSystem, Path, String as Str, pipe } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { modelsIn } from "#/model-use/index.ts";

/** @hime5 workers-ai-check.used-models.grep */
const GREP = [
  "grep",
  "-I",
  "-l",
  "-z",
  "-F",
  "@cf/",
  "--",
  ":(top,glob)**/*.ts",
  ":(top,glob)**/*.tsx",
  ":(top,exclude)*.test.ts",
];

const modelsInRepository = Effect.fn("workersAi.usedModels")(function* modelsInRepository() {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = yield* spawner.string(ChildProcess.make("git", ["rev-parse", "--show-toplevel"]));
  const listed = yield* spawner.string(ChildProcess.make("git", GREP, { cwd: Str.trim(root) }));
  const files = pipe(Str.split(listed, "\0"), Arr.filter(Str.isNonEmpty));
  const sources = yield* Effect.forEach(
    files,
    (file) =>
      fileSystem
        .readFileString(path.join(Str.trim(root), file))
        .pipe(Effect.map((text) => ({ file, text }))),
    { concurrency: 1 },
  );
  return modelsIn(sources);
});

/** @internal */
export const usedModels = modelsInRepository;

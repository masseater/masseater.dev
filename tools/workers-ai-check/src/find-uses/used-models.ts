import { publicCheckouts } from "@masseater.dev/public-checkouts";
import { Array as Arr, Effect, FileSystem, Path, String as Str, pipe } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { modelsIn } from "#/model-use/index.ts";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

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
  ":(top,exclude)*.test.fixture.ts",
];

const sourcesIn = Effect.fn(function* sourcesIn({ directory }: Checkout) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const listed = yield* spawner.string(ChildProcess.make("git", GREP, { cwd: directory }));
  return yield* Effect.forEach(
    pipe(Str.split(listed, "\0"), Arr.filter(Str.isNonEmpty)),
    (file) =>
      fileSystem
        .readFileString(path.join(directory, file))
        .pipe(Effect.map((text) => ({ file, text }))),
    { concurrency: 1 },
  );
});

const modelsInRepositories = Effect.fn(function* modelsInRepositories() {
  const checkouts = yield* publicCheckouts;
  const sources = yield* Effect.forEach(checkouts, sourcesIn, { concurrency: 1 });
  return modelsIn(Arr.flatten(sources));
});

/** @internal */
export const usedModels = modelsInRepositories;

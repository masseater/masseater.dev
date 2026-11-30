import { mustSucceed } from "@r_masseater/masseater-utils/github-workflow";
import { Config, Effect, FileSystem, Path } from "effect";

import { workspace } from "#/entities/workspace/index.ts";

const PERSIST = ".persist";
const ARCHIVE = "persist.tar";

const locations = Effect.gen(function* locations() {
  const path = yield* Path.Path;
  const directory = yield* Config.String("DIRECTORY");
  const { workspaceRoot } = yield* workspace;
  const base = path.join(workspaceRoot, directory);
  return { persist: path.join(base, PERSIST), archive: path.join(base, ARCHIVE) };
});

/** @internal */
export const packPersist = Effect.gen(function* packPersist() {
  const fileSystem = yield* FileSystem.FileSystem;
  const { persist, archive } = yield* locations;
  if (yield* fileSystem.exists(persist)) {
    yield* mustSucceed({ command: "tar", args: ["-cf", archive, "-C", persist, "."] });
  }
});

/** @internal */
export const unpackPersist = Effect.gen(function* unpackPersist() {
  const fileSystem = yield* FileSystem.FileSystem;
  const { persist, archive } = yield* locations;
  yield* fileSystem.makeDirectory(persist, { recursive: true });
  yield* mustSucceed({ command: "tar", args: ["-xf", archive, "-C", persist] });
  yield* fileSystem.remove(archive);
});

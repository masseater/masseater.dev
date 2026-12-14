import { createZstdCompress, createZstdDecompress } from "node:zlib";

import { pipeThroughSimple } from "@effect/platform-node/NodeStream";
import { fail } from "@r_masseater/node-repo/github-workflow";
import type { WorkflowFailed } from "@r_masseater/node-repo/github-workflow";
import { Config, Effect, FileSystem, Path, Stream } from "effect";
import { ChildProcess } from "effect/process";

import { workspace } from "#/workspace/index.ts";

/** @hime5 repository-ci.archive-persist.persist */
const PERSIST = ".persist";

/** @hime5 repository-ci.archive-persist.archive */
const ARCHIVE = "persist.tar.zst";

/** @hime5 repository-ci.archive-persist.success */
const SUCCESS = 0;

/** @hime5 repository-ci.archive-persist.locations */
const locations = Effect.gen(function* locations() {
  const path = yield* Path.Path;
  const directory = yield* Config.String("DIRECTORY");
  const { workspaceRoot } = yield* workspace;
  const base = path.join(workspaceRoot, directory);
  return { persist: path.join(base, PERSIST), archive: path.join(base, ARCHIVE) };
});

const tarSucceeded = (code: number): Effect.Effect<void, WorkflowFailed> =>
  Effect.when(fail(`tar exited with ${code}`), Effect.succeed(code !== SUCCESS)).pipe(
    Effect.asVoid,
  );

/**
 * @hime5 repository-ci.archive-persist.pack-persist
 * @internal
 */
export const packPersist = Effect.gen(function* packPersist() {
  const fileSystem = yield* FileSystem.FileSystem;
  const { persist, archive } = yield* locations;
  if (!(yield* fileSystem.exists(persist))) {
    return;
  }
  const tar = yield* ChildProcess.make("tar", ["-cf", "-", "-C", persist, "."], {
    stdin: "ignore",
    stderr: "inherit",
  });
  yield* tar.stdout.pipe(
    pipeThroughSimple(() => createZstdCompress()),
    Stream.orDie,
    Stream.run(fileSystem.sink(archive)),
  );
  yield* tar.exitCode.pipe(Effect.flatMap(tarSucceeded));
}).pipe(Effect.scoped);

/**
 * @hime5 repository-ci.archive-persist.unpack-persist
 * @internal
 */
export const unpackPersist = Effect.gen(function* unpackPersist() {
  const fileSystem = yield* FileSystem.FileSystem;
  const { persist, archive } = yield* locations;
  yield* fileSystem.makeDirectory(persist, { recursive: true });
  const tar = yield* ChildProcess.make("tar", ["-xf", "-", "-C", persist], {
    stdin: fileSystem.stream(archive).pipe(
      pipeThroughSimple(() => createZstdDecompress()),
      Stream.orDie,
    ),
    stdout: "inherit",
    stderr: "inherit",
  });
  yield* tar.exitCode.pipe(Effect.flatMap(tarSucceeded));
  yield* fileSystem.remove(archive);
}).pipe(Effect.scoped);

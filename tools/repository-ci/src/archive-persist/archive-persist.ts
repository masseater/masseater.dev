import { createZstdCompress, createZstdDecompress } from "node:zlib";

import { pipeThroughSimple } from "@effect/platform-node/NodeStream";
import { Config, Effect, FileSystem, Path, Schema, Stream } from "effect";
import { Command } from "effect/cli";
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

const taggedError = Schema.TaggedError;

class TarFailed extends taggedError<TarFailed, { readonly brand: unique symbol }>()("TarFailed", {
  message: Schema.String,
}) {}

const tarSucceeded = (code: number): Effect.Effect<void, TarFailed> =>
  TarFailed.make({ message: `tar exited with ${String(code)}` }).pipe(
    Effect.when(Effect.succeed(code !== SUCCESS)),
    Effect.asVoid,
  );

/** @hime5 repository-ci.archive-persist.packed */
const packed = Effect.gen(function* packed() {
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
 * @hime5 repository-ci.archive-persist.pack-persist
 * @internal
 */
export const packPersist = Command.make("pack-persist", {}, () => packed);

/** @hime5 repository-ci.archive-persist.unpacked */
const unpacked = Effect.gen(function* unpacked() {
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

/**
 * @hime5 repository-ci.archive-persist.unpack-persist
 * @internal
 */
export const unpackPersist = Command.make("unpack-persist", {}, () => unpacked);

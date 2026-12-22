import { readWantedLockfile } from "@pnpm/lockfile.fs";
import type { LockfileObject } from "@pnpm/lockfile.types";
import { run } from "@r_masseater/node-repo/process";
import { Effect, FileSystem, Option, Path, Schema } from "effect";

/** @hime5 repository-ci.lockfile.file */
const FILE = "pnpm-lock.yaml";

const taggedError = Schema.TaggedError;

/** @internal */
export class LockfileError extends taggedError<LockfileError, { readonly brand: unique symbol }>()(
  "LockfileError",
  { directory: Schema.String },
) {}

/** @internal */
export const lockfileIn = (directory: string): Effect.Effect<LockfileObject, LockfileError> =>
  Effect.tryPromise({
    try: () => readWantedLockfile(directory, { ignoreIncompatible: false }),
    catch: () => LockfileError.make({ directory }),
  }).pipe(
    Effect.flatMap((lockfile) =>
      Effect.fromOption(Option.fromNullishOr(lockfile)).pipe(
        Effect.mapError(() => LockfileError.make({ directory })),
      ),
    ),
  );

/** @internal */
export const lockfileAt = Effect.fn(function* lockfileAt(revision: string) {
  const text = yield* run("git", ["show", `${revision}:${FILE}`]);
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* fs.makeTempDirectoryScoped();
  yield* fs.writeFileString(path.join(directory, FILE), text);
  return yield* lockfileIn(directory);
}, Effect.scoped);

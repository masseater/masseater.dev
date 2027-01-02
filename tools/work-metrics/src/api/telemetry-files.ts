import { Array as Arr, Effect, FileSystem, Path, pipe } from "effect";
import type { PlatformError } from "effect/PlatformError";

/** @internal */
export const readTelemetry = <Item, Failure>(
  reader: (text: string) => Effect.Effect<readonly Item[], Failure>,
): ((
  file: string,
) => Effect.Effect<readonly Item[], Failure | PlatformError, FileSystem.FileSystem>) =>
  Effect.fn(function* read(
    file: string,
  ): Effect.fn.Return<readonly Item[], Failure | PlatformError, FileSystem.FileSystem> {
    const fileSystem = yield* FileSystem.FileSystem;
    const text = yield* fileSystem
      .readFileString(file)
      .pipe(Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed("")));
    return yield* reader(text);
  });

/** @internal */
export const directoriesIn = Effect.fn(function* directoriesIn(root: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const names = yield* fileSystem.readDirectory(root);
  return pipe(
    names,
    Arr.map((name) => ({ name, directory: path.join(root, name) })),
  );
});

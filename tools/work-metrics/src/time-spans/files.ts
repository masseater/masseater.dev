import { profilesInFile, spansInFile } from "@r_masseater/workers-otel/vitest-otlp/collector-files";
import { Array as Arr, Effect, FileSystem, Path, pipe } from "effect";

import { readTelemetry } from "#/api/index.ts";

/** @hime5 work-metrics.files.span-files */
const SPAN_FILES = ["traces.jsonl", "ci.jsonl"];

/** @hime5 work-metrics.files.profile-files */
const PROFILE_FILES = ["profiles.jsonl"];

const telemetryIn = <Item, Failure>(
  names: readonly string[],
  read: (file: string) => Effect.Effect<readonly Item[], Failure, FileSystem.FileSystem>,
): ((
  directories: readonly string[],
) => Effect.Effect<readonly Item[], Failure, FileSystem.FileSystem | Path.Path>) =>
  Effect.fn(function* readTelemetryFiles(directories: readonly string[]) {
    const path = yield* Path.Path;
    const fileSystem = yield* FileSystem.FileSystem;
    const files = pipe(
      directories,
      Arr.flatMap((directory) =>
        pipe(
          names,
          Arr.map((name) => path.join(directory, name)),
        ),
      ),
    );
    const found = yield* Effect.forEach(
      files,
      (file) => read(file).pipe(Effect.provideService(FileSystem.FileSystem, fileSystem)),
      { concurrency: 4 },
    );
    return Arr.flatten(found);
  });

/** @internal */
export const spansInDirectories = telemetryIn(SPAN_FILES, readTelemetry(spansInFile));

/** @internal */
export const profilesInDirectories = telemetryIn(PROFILE_FILES, readTelemetry(profilesInFile));

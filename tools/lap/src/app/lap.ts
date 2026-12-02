import { Array as Arr, Effect, Path } from "effect";
import { Argument, Command } from "effect/cli";

import {
  appendLine,
  keepSummary,
  lapDirectory,
  lapLine,
  runCommand,
  withCollector,
} from "#/features/record-lap/index.ts";
import type { Invocation, Lap } from "#/features/record-lap/index.ts";

const USAGE_EXIT = 2;
const REPOSITORY_ROOT = ["..", "..", "..", ".."];
const COLLECTOR_CONFIG = [".github", "actions", "setup", "otelcol.yaml"];

const setExitCode = (exitCode: number): Effect.Effect<void> =>
  Effect.sync(() => {
    process.exitCode = exitCode;
  });

const record = Effect.fn("lap.record")(function* record(directory: string, finished: Lap) {
  const path = yield* Path.Path;
  const line = yield* lapLine(finished);
  yield* appendLine(path.join(directory, "traces.jsonl"), line);
  yield* keepSummary(directory).pipe(Effect.ignore);
});

const timed = Effect.fn("lap.timed")(function* timed(invocation: Invocation) {
  const path = yield* Path.Path;
  const directory = yield* lapDirectory(invocation.name);
  const config = path.resolve(import.meta.dirname, ...REPOSITORY_ROOT, ...COLLECTOR_CONFIG);
  const run = runCommand(invocation.command);
  const timing = yield* withCollector({ directory, config }, run);
  yield* record(directory, { ...invocation, ...timing });
  return timing.exitCode;
});

const command = Command.make(
  "lap",
  {
    name: Argument.String("name").pipe(Argument.withDescription("Name of the run directory")),
    command: Argument.String("command").pipe(
      Argument.withDescription("The command to run after --, with its arguments"),
      Argument.variadic(),
    ),
  },
  ({ name, command: words }) =>
    Arr.match(words, {
      onEmpty: () => Effect.succeed(USAGE_EXIT),
      onNonEmpty: (nonEmpty) => timed({ name, command: nonEmpty }),
    }).pipe(Effect.flatMap(setExitCode)),
);

/** @internal */
export const lap = Command.run(command, { version: "0.0.0" });

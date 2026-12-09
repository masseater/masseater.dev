import { Array as Arr, Effect, Path } from "effect";
import { Argument, Command } from "effect/cli";

import {
  appendLine,
  keepSummary,
  lapDirectory,
  lapLine,
  runCommand,
  withCollector,
} from "#/record-lap/index.ts";
import type { Invocation, Lap } from "#/record-lap/index.ts";

/** @hime5 lap.lap.usage-exit */
const USAGE_EXIT = 2;

/** @hime5 lap.lap.repository-root */
const REPOSITORY_ROOT = ["..", "..", "..", ".."];

/** @hime5 lap.lap.collector-config */
const COLLECTOR_CONFIG = [".claude", "hooks", "otelcol.yaml"];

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

/** @hime5 lap.lap.command */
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

/**
 * @hime5 lap.lap.lap
 * @internal
 */
export const lap = Command.run(command, { version: "0.0.0" });

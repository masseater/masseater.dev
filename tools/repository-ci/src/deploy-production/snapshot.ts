import { run } from "@r_masseater/node-repo/process";
import {
  Array as Arr,
  Config,
  Console,
  Duration,
  Effect,
  FileSystem,
  Path,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { ChildProcessSpawner } from "effect/process";

/** @hime5 repository-ci.snapshot.processes */
const PROCESSES = ["-eo", "pid,ppid,etimes,stat,pcpu,wchan:32,args", "--forest", "--width", "300"];

/** @hime5 repository-ci.snapshot.sockets */
const SOCKETS = ["-tnp"];

/** @hime5 repository-ci.snapshot.node-processes */
const NODE_PROCESSES = ["^(node|node-MainThread)$"];

/** @hime5 repository-ci.snapshot.report-signal */
const REPORT_SIGNAL = "SIGUSR2";

/** @hime5 repository-ci.snapshot.report-on-signal */
const REPORT_ON_SIGNAL = "--report-on-signal";

/** @hime5 repository-ci.snapshot.stack-variable */
export const STACK_VARIABLE = "DEPLOY_STACK";

/** @hime5 repository-ci.snapshot.hang-directory-name */
const HANG_DIRECTORY = "deploy-hang";

const taggedError = Schema.TaggedError;

class SignalFailed extends taggedError<SignalFailed, { readonly brand: unique symbol }>()(
  "SignalFailed",
  { pid: Schema.String },
) {}

/** @hime5 repository-ci.snapshot.unavailable */
const UNAVAILABLE = "unavailable";

const shown = (
  program: string,
  args: readonly string[],
): Effect.Effect<string, never, ChildProcessSpawner.ChildProcessSpawner> =>
  run(program, args).pipe(Effect.orElseSucceed(() => UNAVAILABLE));

const section = (title: string, output: string): string => `== ${title}\n${output}`;

/**
 * @hime5 repository-ci.snapshot.hang-directory
 * @internal
 */
export const hangDirectory = Effect.gen(function* hangDirectory() {
  const path = yield* Path.Path;
  const temporary = yield* Config.String("RUNNER_TEMP");
  return path.join(temporary, HANG_DIRECTORY);
});

/** @internal */
export const reportOptions = (inherited: string, directory: string): string =>
  pipe(
    [inherited, REPORT_ON_SIGNAL, "--report-exclude-env", `--report-directory=${directory}`],
    Arr.filter(Str.isNonEmpty),
    Arr.join(" "),
  );

const environmentOf = Effect.fn(
  function* environmentOf(pid: string) {
    const fileSystem = yield* FileSystem.FileSystem;
    const environ = yield* fileSystem.readFileString(`/proc/${pid}/environ`);
    return pipe(environ, Str.split("\0"));
  },
  Effect.tapError((failure) => Effect.logWarning("snapshot.environment_unreadable", failure)),
  Effect.orElseSucceed((): readonly string[] => []),
);

const reportsOnSignal =
  (stack: string) =>
  (variables: readonly string[]): boolean =>
    pipe(variables, Arr.contains(`${STACK_VARIABLE}=${stack}`)) &&
    pipe(
      variables,
      Arr.some(
        (variable) =>
          pipe(variable, Str.startsWith("NODE_OPTIONS=")) &&
          pipe(variable, Str.includes(REPORT_ON_SIGNAL)),
      ),
    );

const signalled = (pid: string): Effect.Effect<void> =>
  Effect.try({
    try: () => process.kill(Number(pid), REPORT_SIGNAL),
    catch: () => SignalFailed.make({ pid }),
  }).pipe(Effect.ignore);

const reportNodeProcesses = Effect.fn(function* reportNodeProcesses(stack: string) {
  const output = yield* run("pgrep", NODE_PROCESSES).pipe(
    Effect.tapError((failure) => Effect.logWarning("snapshot.no_node_processes", failure)),
    Effect.orElseSucceed(() => ""),
  );
  const pids = pipe(
    output,
    Str.linesIterator,
    Arr.fromIterable,
    Arr.map(Str.trim),
    Arr.filter(Str.isNonEmpty),
  );
  const environments = yield* Effect.forEach(pids, environmentOf, { concurrency: "unbounded" });
  const reporting = pipe(
    Arr.zip(pids, environments),
    Arr.filter(([, variables]) => reportsOnSignal(stack)(variables)),
    Arr.map(([pid]) => pid),
  );
  yield* Effect.forEach(reporting, signalled, { concurrency: "unbounded", discard: true });
});

/** @internal */
export const snapshotAfter = Effect.fn(function* snapshotAfter(
  stack: string,
  wait: Duration.Duration,
) {
  yield* Effect.sleep(wait);
  const [processes, sockets] = yield* Effect.all([shown("ps", PROCESSES), shown("ss", SOCKETS)], {
    concurrency: "unbounded",
  });
  const report = `${stack} has not finished after ${Duration.format(wait)}\n${section("processes", processes)}\n${section("sockets", sockets)}`;
  yield* Console.error(`::group::${stack} is still running\n${report}\n::endgroup::`);
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = yield* hangDirectory;
  yield* fileSystem.makeDirectory(directory, { recursive: true });
  yield* fileSystem.writeFileString(path.join(directory, `${stack}.txt`), report);
  yield* reportNodeProcesses(stack);
});

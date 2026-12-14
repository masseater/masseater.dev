import { finished } from "@r_masseater/node-repo/github-workflow";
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
const PROCESSES = {
  command: "ps",
  args: ["-eo", "pid,ppid,etimes,stat,pcpu,wchan:32,args", "--forest", "--width", "300"],
};

/** @hime5 repository-ci.snapshot.sockets */
const SOCKETS = { command: "ss", args: ["-tnp"] };

/** @hime5 repository-ci.snapshot.node-processes */
const NODE_PROCESSES = { command: "pgrep", args: ["^(node|node-MainThread)$"] };

/** @hime5 repository-ci.snapshot.report-signal */
const REPORT_SIGNAL = "SIGUSR2";

/** @hime5 repository-ci.snapshot.report-on-signal */
const REPORT_ON_SIGNAL = "--report-on-signal";

/** @hime5 repository-ci.snapshot.stack-variable */
export const STACK_VARIABLE = "DEPLOY_STACK";

/** @hime5 repository-ci.snapshot.hang-directory-name */
const HANG_DIRECTORY = "deploy-hang";

/** @hime5 repository-ci.snapshot.signal-failed */
const taggedError = Schema.TaggedError;

class SignalFailed extends taggedError<SignalFailed, { readonly brand: unique symbol }>()(
  "SignalFailed",
  { pid: Schema.String },
) {}

/** @hime5 repository-ci.snapshot.unavailable */
const unavailable = { output: "unavailable", code: 1 } as const;

/** @hime5 repository-ci.snapshot.finished */
type Finished = Readonly<{ output: string; code: number }>;

const collect = (
  command: Readonly<{ command: string; args: readonly string[] }>,
): Effect.Effect<Finished, never, ChildProcessSpawner.ChildProcessSpawner> =>
  finished(command).pipe(Effect.orElseSucceed(() => unavailable));

const section = (title: string, { output }: Readonly<{ output: string }>): string =>
  `== ${title}\n${output}`;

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

const environmentOf = (
  pid: string,
): Effect.Effect<readonly string[], never, FileSystem.FileSystem> =>
  Effect.gen(function* readEnvironment() {
    const fileSystem = yield* FileSystem.FileSystem;
    const environ = yield* fileSystem.readFileString(`/proc/${pid}/environ`);
    return pipe(environ, Str.split("\0"));
  }).pipe(Effect.orElseSucceed((): readonly string[] => []));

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

const reportNodeProcesses = Effect.fn("reportNodeProcesses")(function* reportNodeProcesses(
  stack: string,
) {
  const { output } = yield* collect(NODE_PROCESSES);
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
export const snapshotAfter = Effect.fn("snapshotAfter")(function* snapshotAfter(
  stack: string,
  wait: Duration.Duration,
) {
  yield* Effect.sleep(wait);
  const [processes, sockets] = yield* Effect.all([collect(PROCESSES), collect(SOCKETS)], {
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

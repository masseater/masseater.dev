import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { expect, layer } from "@effect/vitest";
import { Array as Arr, Effect, FileSystem, Option, Path } from "effect";
import type { PlatformError } from "effect/PlatformError";
import { ChildProcess } from "effect/process";
import type { ChildProcessSpawner } from "effect/process";

import { runCommand } from "./run.ts";

/** @hime5 lap.run.boundary.test.usage-exit */
const USAGE_EXIT = 2;

/** @hime5 lap.run.boundary.test.success-exit */
const SUCCESS_EXIT = 0;

/** @hime5 lap.run.boundary.test.expected-run-count */
const EXPECTED_RUN_COUNT = 1;

/** @hime5 lap.run.boundary.test.lap-bin-path */
const lapBinPath = Effect.gen(function* resolveLapBin() {
  const path = yield* Path.Path;
  return path.resolve(import.meta.dirname, "../../bin/lap.ts");
});

const envOption = (
  env: Readonly<Record<string, string>> | undefined,
): Readonly<{ env?: Readonly<Record<string, string>> }> =>
  Option.match(Option.fromUndefinedOr(env), {
    onNone: () => ({}),
    onSome: (present) => ({ env: present }),
  });

const runLapCli: (
  args: readonly string[],
  env?: Readonly<Record<string, string>>,
) => Effect.Effect<number, PlatformError, Path.Path | ChildProcessSpawner.ChildProcessSpawner> =
  Effect.fn(function* runLapCli(args: readonly string[], env?: Readonly<Record<string, string>>) {
    const bin = yield* lapBinPath;
    const handle = yield* ChildProcess.make(process.execPath, [bin, ...args], {
      ...envOption(env),
      extendEnv: true,
      stdout: "ignore",
      stderr: "ignore",
    });
    const code = yield* handle.exitCode;
    return Number(code);
  }, Effect.scoped);

const readOnlyRunTrace = Effect.fn(function* readOnlyRunTrace(
  cacheHome: string,
): Effect.fn.Return<
  Readonly<{ runs: readonly string[]; content: string }>,
  PlatformError,
  FileSystem.FileSystem | Path.Path
> {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const lapRoot = path.join(cacheHome, "lap");
  const runs = yield* fileSystem.readDirectory(lapRoot);
  const firstRun = Option.getOrThrow(Arr.head(runs));
  const content = yield* fileSystem.readFileString(path.join(lapRoot, firstRun, "traces.jsonl"));
  return { runs, content };
});

layer(nodeServices)("lap CLI boundary", (it) => {
  it.effect("runCommand spawns a child process with OTLP env and measures elapsed millis", () =>
    Effect.gen(function* verifyRunCommand() {
      const result = yield* runCommand([process.execPath, "-e", "process.exit(0)"]);

      expect(result.exitCode).toBe(SUCCESS_EXIT);
      expect(result.endMillis).toBeGreaterThanOrEqual(result.startMillis);
    }),
  );

  it.effect("lap CLI exits with usage code 2 when no command is given", () =>
    Effect.gen(function* verifyUsageExit() {
      const exitCode = yield* runLapCli(["missing-command"]);

      expect(exitCode).toBe(USAGE_EXIT);
    }),
  );

  it.effect("lap CLI runs a subprocess, propagates exit code, and writes traces.jsonl", () =>
    Effect.gen(function* verifySubprocessRun() {
      const fileSystem = yield* FileSystem.FileSystem;
      const cacheHome = yield* fileSystem.makeTempDirectoryScoped({ prefix: "lap-boundary-" });
      const exitCode = yield* runLapCli(
        ["probe", "--", process.execPath, "-e", "process.exit(0)"],
        { XDG_CACHE_HOME: cacheHome, PATH: "/usr/bin:/bin" },
      );
      const { runs, content } = yield* readOnlyRunTrace(cacheHome);

      expect(exitCode).toBe(SUCCESS_EXIT);
      expect(runs).toHaveLength(EXPECTED_RUN_COUNT);
      expect(content).toContain('"name":"probe"');
    }).pipe(Effect.scoped),
  );
});

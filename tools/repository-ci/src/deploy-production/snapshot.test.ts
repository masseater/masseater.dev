import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import {
  Array as Arr,
  ConfigProvider,
  Duration,
  Effect,
  FileSystem,
  Path,
  Stream,
  String as Str,
  pipe,
} from "effect";
import type { Config, PlatformError, Scope } from "effect";
import { ChildProcess } from "effect/process";
import type { ChildProcessSpawner } from "effect/process";
import { expect, it } from "vite-plus/test";

import { STACK_VARIABLE, reportOptions, snapshotAfter } from "./snapshot.ts";

/** @hime5 repository-ci.snapshot.test.no-wait */
const NO_WAIT = Duration.fromInputUnsafe("1 millis");

/** @hime5 repository-ci.snapshot.test.answering-node */
const ANSWERING_NODE = "console.log('ready'); process.stdin.resume();";

/** @hime5 repository-ci.snapshot.test.report-completed */
const REPORT_COMPLETED = "Node.js report completed";

/** @hime5 repository-ci.snapshot.test.stack */
const STACK = "portfolio";

const run = (
  effect: Effect.Effect<
    void,
    Config.ConfigError | PlatformError.PlatformError,
    ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path | Scope.Scope
  >,
): Promise<void> => Effect.runPromise(effect.pipe(Effect.scoped, Effect.provide(nodeServices)));

it("writes the processes and the sockets of the runner to the deploy-hang directory", () =>
  run(
    Effect.gen(function* written() {
      const fileSystem = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const temporary = yield* fileSystem.makeTempDirectoryScoped();
      const environment = ConfigProvider.fromUnknown({ RUNNER_TEMP: temporary });
      yield* snapshotAfter("portfolio", NO_WAIT).pipe(
        Effect.provideService(ConfigProvider.ConfigProvider, environment),
      );
      const report = yield* fileSystem.readFileString(
        path.join(temporary, "deploy-hang", "portfolio.txt"),
      );

      expect(report).toContain("portfolio has not finished after");
      expect(report).toContain("== processes");
      expect(report).toContain("== sockets");
    }),
  ));

const answeringNode = Effect.fn("answeringNode")(function* answeringNode(directory: string) {
  const handle = yield* ChildProcess.make(process.execPath, ["-e", ANSWERING_NODE], {
    env: { NODE_OPTIONS: reportOptions("", directory), [STACK_VARIABLE]: STACK },
    extendEnv: true,
  });
  const lines = yield* handle.stdout.pipe(Stream.decodeText(), Stream.splitLines, Stream.toPull);
  yield* lines.pipe(Effect.orDie);
  const answered = handle.stderr.pipe(
    Stream.decodeText(),
    Stream.splitLines,
    Stream.takeUntil(Str.includes(REPORT_COMPLETED)),
    Stream.runDrain,
    Effect.orDie,
  );
  return { pid: handle.pid, answered };
});

const reportIn = Effect.fn("reportIn")(function* reportIn(directory: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const reports = yield* fileSystem.readDirectory(directory);
  const json = pipe(reports, Arr.filter(Str.endsWith(".json")), Arr.join(""));
  return yield* fileSystem.readFileString(path.join(directory, json));
});

it("asks only the node processes of the stack to write a diagnostic report", () =>
  run(
    Effect.gen(function* reported() {
      const fileSystem = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const temporary = yield* fileSystem.makeTempDirectoryScoped();
      const directory = path.join(temporary, "deploy-hang");
      const node = yield* answeringNode(directory);
      yield* snapshotAfter(STACK, NO_WAIT).pipe(
        Effect.provideService(
          ConfigProvider.ConfigProvider,
          ConfigProvider.fromUnknown({ RUNNER_TEMP: temporary }),
        ),
      );
      yield* node.answered;
      const report = yield* reportIn(directory);

      expect(report).toContain(`"processId": ${node.pid}`);
      expect(report).not.toContain("environmentVariables");
    }),
  ));

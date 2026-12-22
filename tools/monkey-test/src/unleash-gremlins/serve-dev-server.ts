import { Config, Duration, Effect, Option, Schedule } from "effect";
import type { Scope } from "effect";
import { HttpClient } from "effect/http";
import { ChildProcess, ChildProcessSpawner } from "effect/process";

import { passedEnv } from "#/process-env.ts";
import { runProcess } from "#/run-process.ts";
import type { DesktopApp } from "#/unleash-gremlins/tauri-config.ts";

/** @hime5 monkey-test.serve-dev-server.install */
const INSTALL = ["install", "--frozen-lockfile", "--ignore-scripts", "--filter", "{.}..."];

/** @hime5 monkey-test.serve-dev-server.install-minutes */
const INSTALL_MINUTES = 10;

/** @hime5 monkey-test.serve-dev-server.success */
const SUCCESS = 0;

/** @hime5 monkey-test.serve-dev-server.start-timeout-seconds */
const START_TIMEOUT_SECONDS = 180;

/** @hime5 monkey-test.serve-dev-server.poll-seconds */
const POLL_SECONDS = 1;

/** @hime5 monkey-test.serve-dev-server.kill-after-seconds */
const KILL_AFTER_SECONDS = 2;

const answers = Effect.fn(function* answers(url: string) {
  const client = yield* HttpClient.HttpClient;
  yield* client.get(url);
});

const waitUntilServing = (url: string): Effect.Effect<boolean, never, HttpClient.HttpClient> => {
  const poll = Schedule.spaced(Duration.seconds(POLL_SECONDS));
  const limit = Duration.seconds(START_TIMEOUT_SECONDS);
  return answers(url).pipe(
    Effect.retry(poll),
    Effect.timeoutOption(limit),
    Effect.map(Option.isSome),
    Effect.orElseSucceed(() => false),
  );
};

const started = Effect.fn(function* started(app: DesktopApp) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const home = yield* Config.String("HOME");
  const env = { ...(yield* passedEnv), HOME: home };
  const installed = yield* runProcess({
    command: "vp",
    args: INSTALL,
    cwd: app.dir,
    env,
    timeout: Duration.minutes(INSTALL_MINUTES),
  });
  if (!Option.contains(installed.exit, SUCCESS)) {
    return false;
  }
  yield* spawner.spawn(
    ChildProcess.make("sh", ["-c", `exec ${app.command}`], {
      cwd: app.dir,
      env,
      extendEnv: false,
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
      forceKillAfter: Duration.seconds(KILL_AFTER_SECONDS),
    }),
  );
  return yield* waitUntilServing(app.url);
});

/** @internal */
export const serveDevServer = (
  app: DesktopApp,
): Effect.Effect<
  boolean,
  never,
  ChildProcessSpawner.ChildProcessSpawner | HttpClient.HttpClient | Scope.Scope
> => started(app).pipe(Effect.orElseSucceed(() => false));

import { Config, Duration, Effect, Option } from "effect";

import { passedEnv } from "#/process-env.ts";
import { runProcess } from "#/run-process.ts";
import { DevServerDown, startDevServer } from "#/unleash-gremlins/start-dev-server.ts";
import type { DesktopApp } from "#/unleash-gremlins/tauri-config.ts";

/** @hime5 monkey-test.serve-dev-server.install */
const INSTALL = ["install", "--frozen-lockfile", "--ignore-scripts", "--filter", "{.}..."];

/** @hime5 monkey-test.serve-dev-server.install-minutes */
const INSTALL_MINUTES = 10;

/** @hime5 monkey-test.serve-dev-server.success */
const SUCCESS = 0;

/** @internal */
export const serveDevServer = Effect.fn(function* serveDevServer(app: DesktopApp) {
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
    const message = `the dependencies could not be installed: ${installed.output}`;
    return yield* DevServerDown.make({ message });
  }
  return yield* startDevServer({ app, env });
});

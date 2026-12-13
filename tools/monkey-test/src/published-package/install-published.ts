import { Boolean as Bool, Duration, Effect, FileSystem, Option, Result } from "effect";

import { passedEnv } from "#/process-env.ts";
import type { PublishedBin } from "#/published-package/bins.ts";
import { runProcess } from "#/run-process.ts";

/** @hime5 monkey-test.install-published.install-minutes */
const INSTALL_MINUTES = 10;

/** @hime5 monkey-test.install-published.success */
const SUCCESS = 0;

/** @hime5 monkey-test.install-published.installed */
export type Installed = Readonly<{
  directory: string;
  env: Readonly<Record<string, string>>;
}>;

/** @internal */
export const installPublished = Effect.fn("monkey.cli.install")(function* installPublished(
  published: PublishedBin,
) {
  const fs = yield* FileSystem.FileSystem;
  const environment = yield* passedEnv;
  const directory = yield* fs.makeTempDirectoryScoped({ prefix: "monkey-cli-" });
  const env = { ...environment, HOME: directory, NO_COLOR: "1", CI: "1" };
  const result = yield* runProcess({
    command: "npm",
    args: ["install", "--no-audit", "--no-fund", `${published.name}@${published.version}`],
    cwd: directory,
    env,
    timeout: Duration.minutes(INSTALL_MINUTES),
  });
  return Bool.match(result.exit.pipe(Option.contains(SUCCESS)), {
    onTrue: () => Result.succeed<Installed>({ directory, env }),
    onFalse: () => Result.fail(result.output),
  });
});

import { Boolean as Bool, Duration, Effect, FileSystem, Option, Result } from "effect";

import { findingOf } from "#/entities/finding/index.ts";
import type { Finding } from "#/entities/finding/index.ts";
import type { PublishedBin } from "#/entities/published-package/model/bins.ts";
import { passedEnv } from "#/shared/lib/process-env.ts";
import { runProcess } from "#/shared/lib/run-process.ts";

const INSTALL_MINUTES = 10;
const SUCCESS = 0;

export type Installed = Readonly<{
  directory: string;
  env: Readonly<Record<string, string>>;
}>;

const installFailure = (published: PublishedBin, output: string): Finding =>
  findingOf({
    kind: "cli-startup",
    target: `${published.name}@${published.version}`,
    detail: `npm install failed ${output}`,
  });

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
  return Bool.match(Option.contains(result.exit, SUCCESS), {
    onTrue: () => Result.succeed<Installed>({ directory, env }),
    onFalse: () => Result.fail(installFailure(published, result.output)),
  });
});

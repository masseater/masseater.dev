import { Array as Arr, Duration, Effect, Option, Path, Result, pipe } from "effect";

import { installFailureOf } from "#/finding/index.ts";
import { findingOfRun, probesOf } from "#/probe-published-cli/probes.ts";
import { writeInvalidUtf8Inputs } from "#/probe-published-cli/write-bad-inputs.ts";
import { installPublished } from "#/published-package/index.ts";
import type { PublishedBin } from "#/published-package/index.ts";
import { runProcess } from "#/run-process.ts";

/** @hime5 monkey-test.probe-package.probe-minutes */
const PROBE_MINUTES = 2;

/** @hime5 monkey-test.probe-package.workplace */
type Workplace = Readonly<{
  published: PublishedBin;
  directory: string;
  inputs: string;
  env: Readonly<Record<string, string>>;
}>;

const targetOf = (published: PublishedBin, bin: string): string =>
  `${published.name}@${published.version} ${bin}`;

const probeBins = Effect.fn("monkey.cli.bins")(function* probeBins(work: Workplace) {
  const path = yield* Path.Path;
  const plan = pipe(
    work.published.bins,
    Arr.flatMap((bin) =>
      pipe(
        probesOf(work.inputs),
        Arr.map((probe) => ({ bin, probe })),
      ),
    ),
  );
  const runs = yield* Effect.forEach(
    plan,
    ({ bin, probe }) =>
      runProcess({
        command: path.join(work.directory, "node_modules", ".bin", bin),
        args: probe.args,
        cwd: work.directory,
        env: work.env,
        timeout: Duration.minutes(PROBE_MINUTES),
      }).pipe(Effect.map((result) => ({ target: targetOf(work.published, bin), probe, result }))),
    { concurrency: 1 },
  );
  return pipe(
    runs,
    Arr.flatMap((run) => Option.toArray(findingOfRun(run))),
  );
});

const probePackage = Effect.fn("monkey.cli.package")(function* probePackage(
  published: PublishedBin,
) {
  const installed = yield* installPublished(published);
  return yield* Result.match(installed, {
    onFailure: (output) =>
      Effect.succeed([
        installFailureOf({ target: `${published.name}@${published.version}`, output }),
      ]),
    onSuccess: (ready) =>
      writeInvalidUtf8Inputs(ready.directory).pipe(
        Effect.flatMap((inputs) => probeBins({ published, ...ready, inputs })),
      ),
  });
});

/** @internal */
export const probeInstalledPackage = probePackage;

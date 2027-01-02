import {
  Array as Arr,
  Boolean as Bool,
  Duration,
  Effect,
  FileSystem,
  Option,
  Path,
  Record as Rec,
  Result,
  pipe,
} from "effect";
import type { ChildProcessSpawner } from "effect/process";

import { FindingKind, findingOf, installFailureOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";
import { launchBrowser } from "#/launch-browser.ts";
import { chooseDocPages, pagesOfSite } from "#/probe-doc-generator/doc-pages.ts";
import { hostilePackagesOf } from "#/probe-doc-generator/hostile-packages.ts";
import { probeBuiltSite } from "#/probe-doc-generator/probe-site.ts";
import { installPublished, installedBinOf } from "#/published-package/index.ts";
import type { PublishedBin } from "#/published-package/index.ts";
import { runProcess } from "#/run-process.ts";

import { detailOf, groupProblems } from "./layout-problem/index.ts";

/** @hime5 monkey-test.probe-doc-generator.generator */
const GENERATOR = "@r_masseater/agent-visualize";

/** @hime5 monkey-test.probe-doc-generator.bin */
const BIN = "agent-visualize";

/** @hime5 monkey-test.probe-doc-generator.build-minutes */
const BUILD_MINUTES = 5;

/** @hime5 monkey-test.probe-doc-generator.success */
const SUCCESS = 0;

/** @hime5 monkey-test.probe-doc-generator.generator-input */
type Generator = Readonly<{ published: PublishedBin; target: string; seed: number }>;

const buildFailure = (target: string, detail: string): Finding =>
  findingOf({ kind: FindingKind.enums.docBuild, target, detail });

const writePackages = Effect.fn(function* writePackages(
  input: Readonly<{ root: string; seed: number }>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const packages = hostilePackagesOf(input.seed);
  yield* Effect.forEach(
    packages,
    ({ directory, files }) =>
      Effect.forEach(
        Rec.toEntries(files),
        ([file, text]) => {
          const target = path.join(input.root, directory, file);
          return fs
            .makeDirectory(path.dirname(target), { recursive: true })
            .pipe(Effect.andThen(fs.writeFileString(target, text)));
        },
        { concurrency: 1 },
      ),
    { concurrency: 1 },
  );
  return pipe(
    packages,
    Arr.map(({ directory }) => path.join(input.root, directory)),
  );
});

const builtSite = Effect.fn(function* builtSite(input: Generator) {
  const path = yield* Path.Path;
  const installed = yield* installPublished(input.published);
  return yield* Result.match(installed, {
    onFailure: (output) =>
      Effect.succeed(Result.fail(installFailureOf({ target: input.target, output }))),
    onSuccess: Effect.fn(function* run(ready) {
      const packages = yield* writePackages({
        root: path.join(ready.directory, "hostile-input"),
        seed: input.seed,
      });
      const out = path.join(ready.directory, "site");
      const built = yield* runProcess({
        command: path.join(ready.directory, installedBinOf(BIN)),
        args: ["skills", ...packages, "--out", out],
        cwd: ready.directory,
        env: ready.env,
        timeout: Duration.minutes(BUILD_MINUTES),
      });
      return Bool.match(built.exit.pipe(Option.contains(SUCCESS)), {
        onTrue: () => Result.succeed(out),
        onFalse: () =>
          Result.fail(
            buildFailure(input.target, `built nothing from hostile skills: ${built.output}`),
          ),
      });
    }),
  });
});

const probeSite = Effect.fn(function* probeSite(input: Generator & Readonly<{ out: string }>) {
  const fs = yield* FileSystem.FileSystem;
  const files = yield* fs.readDirectory(input.out, { recursive: true });
  const paths = chooseDocPages({ routes: pagesOfSite(files), seed: input.seed });
  const browser = yield* launchBrowser;
  const problems = yield* probeBuiltSite({ browser, root: input.out, paths });
  return pipe(
    groupProblems(problems),
    Arr.map((group) =>
      findingOf({
        kind: FindingKind.enums.docLayout,
        target: input.target,
        detail: detailOf(group),
      }),
    ),
  );
});

const probeGenerator = Effect.fn(function* probeGenerator(input: Generator) {
  const built = yield* builtSite(input);
  return yield* Result.match(built, {
    onFailure: (failure) => Effect.succeed([failure]),
    onSuccess: (out) => probeSite({ ...input, out }),
  });
});

/** @hime5 monkey-test.probe-doc-generator.missing */
const missing: readonly Finding[] = [
  buildFailure(GENERATOR, "is not published, so its output cannot be checked"),
];

/** @internal */
export const probeDocGenerator = (
  input: Readonly<{ published: readonly PublishedBin[]; seed: number }>,
): Effect.Effect<
  readonly Finding[],
  never,
  ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path
> =>
  pipe(
    Arr.findFirst(input.published, ({ name }) => name === GENERATOR),
    Option.match({
      onNone: () => Effect.succeed(missing),
      onSome: (published) =>
        probeGenerator({
          published,
          target: `${published.name}@${published.version}`,
          seed: input.seed,
        }).pipe(
          Effect.scoped,
          Effect.tapError((failure) => Effect.logWarning("doc_generator.unprobed", failure)),
          Effect.orElseSucceed((): readonly Finding[] => missing),
        ),
    }),
  );

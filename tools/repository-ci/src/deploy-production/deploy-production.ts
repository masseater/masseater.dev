import { availableParallelism } from "node:os";

import { fail, mustSucceed } from "@r_masseater/node-repo/github-workflow";
import { Array as Arr, Config, Duration, Effect, Result, Schema, pipe } from "effect";

import { Stacks, deployed, record } from "#/deployment/index.ts";
import { workspace } from "#/workspace/index.ts";

import { STACK_VARIABLE, hangDirectory, reportOptions, snapshotAfter } from "./snapshot.ts";

type Stack = (typeof Stacks.Type)[number];

/** @hime5 repository-ci.deploy-production.stack-timeout-minutes */
const STACK_TIMEOUT_MINUTES = 20;

/** @hime5 repository-ci.deploy-production.longer-stacks */
const LONGER_STACKS: Readonly<Record<string, number>> = { "med-db": 20 };

const timeoutOf = (stack: Stack): Duration.Duration =>
  Duration.minutes(LONGER_STACKS[stack.name] ?? STACK_TIMEOUT_MINUTES);

/** @hime5 repository-ci.deploy-production.snapshot-after-minutes */
const SNAPSHOT_AFTER_MINUTES = 15;

/** @hime5 repository-ci.deploy-production.snapshot-after */
const SNAPSHOT_AFTER = Duration.minutes(SNAPSHOT_AFTER_MINUTES);

const deploy = Effect.fn("deploy")(function* deploy(root: string, { name, filter }: Stack) {
  yield* Effect.annotateCurrentSpan({ stack: name });
  yield* Effect.forkScoped(snapshotAfter(name, SNAPSHOT_AFTER).pipe(Effect.ignore));
  const inherited = yield* Config.String("NODE_OPTIONS").pipe(Config.withDefault(""));
  const reports = yield* hangDirectory;
  yield* mustSucceed({
    command: "vp",
    args: ["run", "--log", "labeled", "--filter", filter, "deploy:production"],
    cwd: root,
    env: { NODE_OPTIONS: reportOptions(inherited, reports), [STACK_VARIABLE]: name },
  });
  const deployment = deployed(name);
  yield* record(deployment);
});

/**
 * @hime5 repository-ci.deploy-production.deploy-production
 * @internal
 */
export const deployProduction = Effect.gen(function* deployProduction() {
  const stacks = yield* Config.String("STACKS").pipe(Effect.flatMap(Schema.decodeEffect(Stacks)));
  const { workspaceRoot } = yield* workspace;
  const results = yield* Effect.forEach(
    stacks,
    (stack) =>
      deploy(workspaceRoot, stack).pipe(
        Effect.scoped,
        Effect.timeout(timeoutOf(stack)),
        Effect.result,
      ),
    { concurrency: availableParallelism() },
  );
  return yield* pipe(
    Arr.zip(stacks, results),
    Arr.filter(([, result]) => Result.isFailure(result)),
    Arr.map(([{ name }]) => name),
    Arr.match({
      onEmpty: () => Effect.void,
      onNonEmpty: (failed) => fail(`deploy:production failed for ${Arr.join(failed, ", ")}`),
    }),
  );
});

import { availableParallelism } from "node:os";

import { run } from "@r_masseater/node-repo/process";
import { Array as Arr, Config, Duration, Effect, Result, Schema, pipe } from "effect";
import { Command } from "effect/cli";

import { Stacks, deployed, record } from "#/deployment/index.ts";
import { workspace } from "#/workspace/index.ts";

import { STACK_VARIABLE, hangDirectory, reportOptions, snapshotAfter } from "./snapshot.ts";

type Stack = (typeof Stacks.Type)[number];

/** @hime5 repository-ci.deploy-production.stack-timeout-minutes */
const STACK_TIMEOUT_MINUTES = 20;

/** @hime5 repository-ci.deploy-production.snapshot-after-minutes */
const SNAPSHOT_AFTER_MINUTES = 15;

/** @hime5 repository-ci.deploy-production.snapshot-after */
const SNAPSHOT_AFTER = Duration.minutes(SNAPSHOT_AFTER_MINUTES);

const taggedError = Schema.TaggedError;

class StacksFailed extends taggedError<StacksFailed, { readonly brand: unique symbol }>()(
  "StacksFailed",
  {
    message: Schema.String,
  },
) {}

const deploy = Effect.fn(function* deploy(root: string, { name, filter }: Stack) {
  yield* Effect.annotateCurrentSpan({ stack: name });
  yield* Effect.forkScoped(
    snapshotAfter(name, SNAPSHOT_AFTER).pipe(Effect.ignore({ log: "Warn" })),
  );
  const inherited = yield* Config.String("NODE_OPTIONS").pipe(Config.withDefault(""));
  const reports = yield* hangDirectory;
  yield* run("vp", ["run", "--log", "labeled", "--filter", filter, "deploy:production"], {
    cwd: root,
    env: { NODE_OPTIONS: reportOptions(inherited, reports), [STACK_VARIABLE]: name },
    show: true,
  });
  const deployment = deployed(name);
  yield* record(deployment);
});

/** @hime5 repository-ci.deploy-production.every-stack */
const everyStack = Effect.gen(function* everyStack() {
  const stacks = yield* Config.String("STACKS").pipe(Effect.flatMap(Schema.decodeEffect(Stacks)));
  const { workspaceRoot } = yield* workspace;
  const results = yield* Effect.forEach(
    stacks,
    (stack) =>
      deploy(workspaceRoot, stack).pipe(
        Effect.scoped,
        Effect.timeout(Duration.minutes(STACK_TIMEOUT_MINUTES)),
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
      onNonEmpty: (failed) =>
        StacksFailed.make({ message: `deploy:production failed for ${Arr.join(failed, ", ")}` }),
    }),
  );
});

/**
 * @hime5 repository-ci.deploy-production.deploy-production
 * @internal
 */
export const deployProduction = Command.make("deploy-production", {}, () => everyStack);

import { writeOutputs } from "@r_masseater/node-repo/actions";
import { Array as Arr, Config, Effect, Option, Order, Schema, pipe } from "effect";
import { Command } from "effect/cli";

import { getJson } from "#/github/index.ts";

/** @hime5 repository-ci.find-persist-run.per-page */
const PER_PAGE = 100;

/** @hime5 repository-ci.find-persist-run.no-run */
const NO_RUN = "";

/** @hime5 repository-ci.find-persist-run.artifact */
const Artifact = Schema.Struct({
  expired: Schema.Boolean,
  created_at: Schema.String,
  workflow_run: Schema.NullOr(Schema.Struct({ id: Schema.Int })),
});

/** @hime5 repository-ci.find-persist-run.artifacts */
const Artifacts = Schema.Struct({ artifacts: Schema.Array(Artifact) });

const byCreation = Order.mapInput(
  Order.String,
  ({ created_at }: typeof Artifact.Type) => created_at,
);

/** @hime5 repository-ci.find-persist-run.latest-run */
const latestRun = Effect.gen(function* latestRun() {
  const name = yield* Config.String("NAME");
  const { artifacts } = yield* getJson(Artifacts)(
    `actions/artifacts?name=${encodeURIComponent(name)}&per_page=${String(PER_PAGE)}`,
  );
  const runId = pipe(
    artifacts,
    Arr.filter(({ expired }) => !expired),
    Arr.match({
      onEmpty: () => Option.none<typeof Artifact.Type>(),
      onNonEmpty: (alive) => Option.some(Arr.max(alive, byCreation)),
    }),
    Option.flatMapNullishOr(({ workflow_run }) => workflow_run),
    Option.match({ onNone: () => NO_RUN, onSome: ({ id }) => String(id) }),
  );
  yield* writeOutputs({ run_id: runId });
});

/**
 * @hime5 repository-ci.find-persist-run.find-persist-run
 * @internal
 */
export const findPersistRun = Command.make("find-persist-run", {}, () => latestRun);

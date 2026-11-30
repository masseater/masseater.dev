import { getJson, writeOutputs } from "@r_masseater/masseater-utils/github-workflow";
import { Array as Arr, Config, Effect, Option, Order, Schema, pipe } from "effect";

const PER_PAGE = 100;
const NO_RUN = "";

const Artifact = Schema.Struct({
  expired: Schema.Boolean,
  created_at: Schema.String,
  workflow_run: Schema.NullOr(Schema.Struct({ id: Schema.Int })),
});

const Artifacts = Schema.Struct({ artifacts: Schema.Array(Artifact) });

const byCreation = Order.mapInput(
  Order.String,
  ({ created_at }: typeof Artifact.Type) => created_at,
);

/** @internal */
export const findPersistRun = Effect.gen(function* findPersistRun() {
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

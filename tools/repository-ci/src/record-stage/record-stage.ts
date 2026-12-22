import { Config, Effect, Schema } from "effect";
import { Command } from "effect/cli";

import { Stacks, record, staged } from "#/deployment/index.ts";

/** @hime5 repository-ci.record-stage.recorded */
const recorded = Effect.gen(function* recorded() {
  const task = yield* Config.String("TASK");
  const stacks = yield* Config.String("STACKS").pipe(Effect.flatMap(Schema.decodeEffect(Stacks)));
  yield* Effect.forEach(stacks, ({ name }) => record(staged(task)(name)), { concurrency: 1 });
});

/**
 * @hime5 repository-ci.record-stage.record-stage
 * @internal
 */
export const recordStage = Command.make("record-stage", {}, () => recorded);

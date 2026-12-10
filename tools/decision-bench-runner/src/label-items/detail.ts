import { Array as Arr, Effect, HashMap, Option, Schema, pipe } from "effect";

import { OutcomeSchema } from "#/item/index.ts";
import type { Outcome } from "#/item/index.ts";
import type { DecisionAdapter } from "#/label-items/openrouter.ts";
import { readJson } from "#/store.ts";

/** @hime5 decision-bench-runner.detail.detail-schema */
export const DetailSchema = Schema.Struct({
  model: Schema.String,
  outcomes: Schema.Array(Schema.Struct({ id: Schema.String, outcome: OutcomeSchema })),
});

export const reusePrior = Effect.fn("reusePrior")(function* reusePrior(
  adapter: DecisionAdapter,
  detailPath: string,
) {
  const detail = yield* readJson(DetailSchema, detailPath);
  const outcomes = Option.match(detail, {
    onNone: (): (typeof DetailSchema.Type)["outcomes"] => [],
    onSome: (found) => found.outcomes,
  });
  const prior = HashMap.fromIterable(
    pipe(
      outcomes,
      Arr.filter(({ outcome }) => outcome.status === "answered"),
      Arr.map(({ id, outcome }): readonly [string, Outcome] => [id, outcome]),
    ),
  );
  const reused: DecisionAdapter = {
    model: adapter.model,
    decide: (item) =>
      prior.pipe(
        HashMap.get(item.id),
        Option.match({
          onNone: () => adapter.decide(item),
          onSome: (outcome) => Effect.succeed(outcome),
        }),
      ),
  };
  return reused;
});

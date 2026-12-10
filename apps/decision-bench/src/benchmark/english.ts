import { TaskIdSchema } from "bench-summary/schema";
import type { TaskId } from "bench-summary/schema";
import { Option, Schema, Array as Arr, pipe } from "effect";

import referenceJson from "./english-reference.json";
import { rankedModels } from "./ranking.ts";
import type { ModelResult, TaskResult } from "./summary.ts";

/** @hime5 decision-bench.english.reference-schema */
const ReferenceSchema = Schema.Struct({
  source: Schema.Struct({
    name: Schema.String,
    url: Schema.String,
    commit: Schema.String,
    retrievedAt: Schema.String,
    license: Schema.String,
  }),
  models: Schema.Array(
    Schema.Struct({
      model: Schema.String,
      entry: Schema.String,
      accuracy: Schema.Finite,
      pairAccuracy: Schema.Finite,
    }),
  ),
});

type Reference = typeof ReferenceSchema.Type;
type EnglishScore = Reference["models"][number];

/** @hime5 decision-bench.english.scores */
export type Scores = Readonly<{ accuracy: number; pairAccuracy: number }>;

/** @hime5 decision-bench.english.english-row */
export type EnglishRow = Readonly<{
  model: ModelResult;
  entry: string;
  english: Scores;
  japanese: Scores;
}>;

const JAPANESE_TASK: TaskId = TaskIdSchema.enums.rules;

/** @hime5 decision-bench.english.empty */
const EMPTY: Reference = {
  source: { name: "", url: "", commit: "", retrievedAt: "", license: "" },
  models: [],
};

/** @hime5 decision-bench.english.reference */
const reference = Option.getOrElse(
  Schema.decodeOption(ReferenceSchema)(referenceJson),
  (): Reference => EMPTY,
);

const japaneseOf = (result: TaskResult): readonly Scores[] => {
  if (result.test.pairs.status === "unavailable") {
    return [];
  }
  return [{ accuracy: result.test.accuracy, pairAccuracy: result.test.pairs.accuracy }];
};

const rowsOf = (model: ModelResult, score: EnglishScore): readonly EnglishRow[] =>
  pipe(
    model.tasks,
    Arr.filter((result) => result.task === JAPANESE_TASK),
    Arr.flatMap((result) => japaneseOf(result)),
    Arr.map((japanese) => ({
      model,
      entry: score.entry,
      english: { accuracy: score.accuracy, pairAccuracy: score.pairAccuracy },
      japanese,
    })),
  );

/** @hime5 decision-bench.english.english-rows */
export const englishRows: readonly EnglishRow[] = pipe(
  rankedModels,
  Arr.flatMap((model) =>
    pipe(
      reference.models,
      Arr.filter((score) => score.model === model.model),
      Arr.flatMap((score) => rowsOf(model, score)),
    ),
  ),
);

/** @hime5 decision-bench.english.english-source */
export const englishSource = reference.source;

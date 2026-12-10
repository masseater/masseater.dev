import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { JaBenchSummarySchema } from "@ocr-decide/measurements/ja-bench-schema";
import type { JaBenchSummary } from "@ocr-decide/measurements/ja-bench-schema";
import { Context, Effect, FileSystem, Layer, Schema, Array as Arr, pipe } from "effect";

import { fileNameOf } from "./engines.ts";
import type { Engine } from "./engines.ts";
import { JaWildTextPagesSchema, SyntheticPagesSchema } from "./page.ts";
import type { Page } from "./page.ts";
import { ResultsError } from "./results-error.ts";

/** @hime5 ocr-bench.results.indent */
const INDENT = { space: 2 } as const;

/** @hime5 ocr-bench.results.root */
const ROOT = new URL("../../", import.meta.url);

/** @hime5 ocr-bench.results.reading-schema */
const ReadingSchema = Schema.Union([
  Schema.Struct({
    id: Schema.String,
    status: Schema.Literal("done"),
    text: Schema.String,
    seconds: Schema.Finite,
    costUsd: Schema.Finite,
  }),
  Schema.Struct({ id: Schema.String, status: Schema.Literal("failed"), reason: Schema.String }),
]);

/** @hime5 ocr-bench.results.engine-results-schema */
const EngineResultsSchema = Schema.Struct({
  engine: Schema.String,
  machine: Schema.String,
  readings: Schema.Array(ReadingSchema),
});

/** @hime5 ocr-bench.results.engine-results-json */
const EngineResultsJson = Schema.fromJsonString(EngineResultsSchema, INDENT);

export type Reading = typeof ReadingSchema.Type;

export type EngineResults = typeof EngineResultsSchema.Type;

export class Results extends Context.Service<
  Results,
  {
    readonly pages: Effect.Effect<readonly Page[], ResultsError>;
    readonly read: (engine: Engine) => Effect.Effect<EngineResults, ResultsError>;
    readonly write: (results: EngineResults) => Effect.Effect<void, ResultsError>;
    readonly writeSummary: (summary: JaBenchSummary) => Effect.Effect<void, ResultsError>;
  }
>()("@ocr-decide/bench/bench/results") {}

const asResultsError = (error: Readonly<{ message: string }>): ResultsError =>
  ResultsError.make({ reason: error.message });

const pathOf = (relative: string): string => new URL(relative, ROOT).pathname;

/** @hime5 ocr-bench.results.summary */
const SUMMARY = new URL("../../../../libs/ocr-measurements/ja-bench.json", import.meta.url)
  .pathname;

/** @hime5 ocr-bench.results.summary-json */
const SummaryJson = Schema.fromJsonString(JaBenchSummarySchema, INDENT);

/** @hime5 ocr-bench.results.empty */
const EMPTY: readonly Reading[] = [];

const resultsPath = (engine: string): string => pathOf(`results/${fileNameOf(engine)}`);

const withImage = (page: (typeof JaWildTextPagesSchema.Type)[number]): Page => ({
  ...page,
  image: pathOf(`.cache/images/${page.id}.png`),
});

/** @hime5 ocr-bench.results.make-results */
const makeResults = Effect.gen(function* makeResults() {
  const fs = yield* FileSystem.FileSystem;
  const synthetic = fs.readFileString(pathOf("data/synthetic.json")).pipe(
    Effect.flatMap(Schema.decodeEffect(SyntheticPagesSchema)),
    Effect.map((pages) =>
      pipe(
        pages,
        Arr.map((page): Page => ({
          id: page.id,
          category: page.category,
          truth: pipe(page.lines, Arr.join("\n")),
          image: pathOf(`data/synthetic/${page.id}.png`),
        })),
      ),
    ),
  );
  const jaWildText = fs.readFileString(pathOf("data/jawildtext.json")).pipe(
    Effect.flatMap(Schema.decodeEffect(JaWildTextPagesSchema)),
    Effect.map((pages) => pipe(pages, Arr.map(withImage))),
  );
  return Results.of({
    pages: Effect.all([synthetic, jaWildText], { concurrency: 1 }).pipe(
      Effect.mapBoth({ onSuccess: (groups) => groups.flat(), onFailure: asResultsError }),
    ),
    read: (engine) =>
      fs.readFileString(resultsPath(engine.id)).pipe(
        Effect.flatMap(Schema.decodeEffect(EngineResultsJson)),
        Effect.catchTag("PlatformError", () =>
          Effect.succeed({ engine: engine.id, machine: "", readings: EMPTY }),
        ),
        Effect.mapError(asResultsError),
      ),
    write: (results) =>
      Schema.encodeEffect(EngineResultsJson)(results).pipe(
        Effect.flatMap((text) => fs.writeFileString(resultsPath(results.engine), `${text}\n`)),
        Effect.mapError(asResultsError),
      ),
    writeSummary: (summary) =>
      Schema.encodeEffect(SummaryJson)(summary).pipe(
        Effect.flatMap((text) => fs.writeFileString(SUMMARY, `${text}\n`)),
        Effect.mapError(asResultsError),
      ),
  });
});

/** @hime5 ocr-bench.results.results-layer */
export const resultsLayer = Layer.effect(Results, makeResults).pipe(Layer.provide(nodeServices));

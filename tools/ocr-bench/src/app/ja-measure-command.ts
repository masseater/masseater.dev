import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { PRODUCT_NAME, openRouter } from "@r_masseater/ocr-decide";
import { Effect, Layer, Ref, Array as Arr, pipe } from "effect";
import { Argument, Command } from "effect/cli";

import { ENGINES, Results, resultsLayer } from "#/entities/bench/index.ts";
import type { Engine, Page } from "#/entities/bench/index.ts";
import { Reader, readerLayer } from "#/features/read-pages/index.ts";
import { writeReport } from "#/features/report-bench/index.ts";

const ONE_AT_A_TIME = { concurrency: 1 } as const;

const NO_ENGINES = 0;

const OPENROUTER = "OpenRouter";

const LOCAL_MACHINE = `${process.platform} ${process.arch}, ${navigator.hardwareConcurrency} CPUs`;

const machineOf = (engine: Engine): string => {
  if (engine.kind === "vlm") {
    return OPENROUTER;
  }
  return LOCAL_MACHINE;
};

const measureEngine = Effect.fn("ocr-ja-bench.engine")(function* measureEngine(
  engine: Engine,
  pages: readonly Page[],
) {
  const results = yield* Results;
  const reader = yield* Reader;
  const previous = yield* results.read(engine);
  const done = new Set(
    pipe(
      previous.readings,
      Arr.filter(({ status }) => status === "done"),
      Arr.map(({ id }) => id),
    ),
  );
  const pending = pipe(
    pages,
    Arr.filter(({ id }) => !done.has(id)),
  );
  const readings = yield* Ref.make(
    pipe(
      previous.readings,
      Arr.filter(({ id }) => done.has(id)),
    ),
  );
  yield* Effect.logInfo(`${engine.id}: ${pending.length} pages to read`);
  yield* reader.read({
    engine,
    pages: pending,
    record: (reading) =>
      Ref.updateAndGet(readings, (all) => [...all, reading]).pipe(
        Effect.flatMap((all) =>
          results.write({ engine: engine.id, machine: machineOf(engine), readings: all }),
        ),
        Effect.orDie,
      ),
  });
});

const selected = (names: readonly string[]): readonly Engine[] => {
  if (names.length === NO_ENGINES) {
    return ENGINES;
  }
  return pipe(
    ENGINES,
    Arr.filter(({ id }) => names.includes(id)),
  );
};

const isMeasurable = ({ kind }: Engine): boolean => kind !== "recorded";

const measure = Effect.fn("measure")(function* measure(names: readonly string[]) {
  const results = yield* Results;
  const pages = yield* results.pages;
  const engines = pipe(selected(names), Arr.filter(isMeasurable));
  yield* Effect.forEach(engines, (engine) => measureEngine(engine, pages), ONE_AT_A_TIME);
  yield* writeReport;
});

const command = Command.make(
  "ja-measure",
  {
    engines: Argument.String("engine").pipe(
      Argument.withDescription("Engines to measure; every engine when none is named"),
      Argument.variadic(),
    ),
  },
  ({ engines }) => measure(engines),
);

const services = Layer.mergeAll(readerLayer.pipe(Layer.provide(openRouter)), resultsLayer);

export const runJaMeasure = (): void => {
  command.pipe(
    Command.run({ version: "0.0.0" }),
    runMainWith({ serviceName: `${PRODUCT_NAME}-ja-bench`, services }),
  );
};

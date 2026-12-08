import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 pod-rattle-engine.extract-command.page */
const PAGE = "../../apps/labs/pages/pod-rattle/index.html";

/** @hime5 pod-rattle-engine.extract-command.output-dir */
const OUTPUT_DIR = "generated";

/** @hime5 pod-rattle-engine.extract-command.output */
const OUTPUT = `${OUTPUT_DIR}/engine.js`;

/** @hime5 pod-rattle-engine.extract-command.start */
const START = "function createEngine(";

/** @hime5 pod-rattle-engine.extract-command.end */
const END = "\n      }\n";

const taggedError = Schema.TaggedError;

class EngineNotFound extends taggedError<EngineNotFound, { readonly brand: unique symbol }>()(
  "EngineNotFound",
  { page: Schema.String },
) {}

const extract = (html: string): Option.Option<string> =>
  pipe(
    Str.indexOf(START)(html),
    Option.map((start) => Str.slice(start)(html)),
    Option.flatMap((rest) =>
      pipe(
        Str.indexOf(END)(rest),
        Option.map((end) => Str.takeLeft(end + END.length)(rest)),
      ),
    ),
  );

/** @hime5 pod-rattle-engine.extract-command.program */
const program = Effect.gen(function* extractEngine() {
  const fileSystem = yield* FileSystem.FileSystem;
  const html = yield* fileSystem.readFileString(PAGE);
  const engine = yield* pipe(
    extract(html),
    Effect.fromOption,
    Effect.mapError(() => EngineNotFound.make({ page: PAGE })),
  );
  yield* fileSystem.makeDirectory(OUTPUT_DIR, { recursive: true });
  yield* fileSystem.writeFileString(OUTPUT, `${engine}\nexport { createEngine };\n`);
});

export const runExtract = (): void => {
  program.pipe(
    Effect.withSpan("pod-rattle-engine.parity.extract"),
    runMain("pod-rattle-engine-extract"),
  );
};

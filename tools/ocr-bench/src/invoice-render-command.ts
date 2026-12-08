import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem, Schema } from "effect";

import { htmlOf, DocumentsSchema } from "#/measurement/index.ts";
import { launchBrowser } from "#/ocr-tooling.ts";

/** @hime5 ocr-bench.invoice-render-command.data */
const DATA = new URL("../data/", import.meta.url);

/** @hime5 ocr-bench.invoice-render-command.one-at-a-time */
const ONE_AT_A_TIME = { concurrency: 1 } as const;

/** @hime5 ocr-bench.invoice-render-command.scale */
const SCALE = { clean: 1.5, degraded: 0.75 } as const;

/** @hime5 ocr-bench.invoice-render-command.render */
const render = Effect.gen(function* render() {
  const fs = yield* FileSystem.FileSystem;
  const documents = yield* fs
    .readFileString(new URL("./documents.json", DATA).pathname)
    .pipe(Effect.flatMap(Schema.decodeEffect(DocumentsSchema)));
  const browser = yield* launchBrowser;
  yield* Effect.forEach(
    documents,
    (document) =>
      Effect.gen(function* screenshot() {
        const page = yield* Effect.promise(() =>
          browser.newPage({ deviceScaleFactor: SCALE[document.condition] }),
        );
        yield* Effect.promise(() => page.setContent(htmlOf(document)));
        const image = yield* Effect.promise(() => page.locator("body").screenshot({ type: "png" }));
        yield* fs.writeFile(new URL(`${document.id}.png`, DATA).pathname, image);
        yield* Effect.promise(() => page.close());
      }).pipe(Effect.withSpan("ocr-measure.render", { attributes: { id: document.id } })),
    ONE_AT_A_TIME,
  );
});

export const runInvoiceRender = (): void => {
  render.pipe(Effect.scoped, runMain("ocr-bench-invoice-render"));
};

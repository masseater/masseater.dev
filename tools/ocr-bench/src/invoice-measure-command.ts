import { runMainWith } from "@r_masseater/node-repo/node-main";
import { PRODUCT_NAME, openRouter } from "@r_masseater/ocr-decide";
import { Effect, Layer } from "effect";

import { measureDocument, Results, resultsLayer } from "#/measure-documents/index.ts";

/** @hime5 ocr-bench.invoice-measure-command.one-at-a-time */
const ONE_AT_A_TIME = { concurrency: 1 } as const;

/** @hime5 ocr-bench.invoice-measure-command.measure */
const measure = Effect.gen(function* measure() {
  const results = yield* Results;
  const documents = yield* results.documents;
  const outcomes = yield* Effect.forEach(
    documents,
    (document) =>
      results.image(document).pipe(Effect.flatMap((image) => measureDocument(document, image))),
    ONE_AT_A_TIME,
  ).pipe(Effect.map((all) => all.flat()));
  yield* results.writeDetails(outcomes);
  yield* results.writeSummary({ outcomes, documents });
});

/** @hime5 ocr-bench.invoice-measure-command.services */
const services = Layer.mergeAll(openRouter, resultsLayer);

export const runInvoiceMeasure = (): void => {
  runMainWith({ serviceName: `${PRODUCT_NAME}-measure`, services })(measure);
};

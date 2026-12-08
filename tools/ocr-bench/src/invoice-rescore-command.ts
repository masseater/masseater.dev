import { runMainWith } from "@r_masseater/node-repo/node-main";
import { Effect, Array as Arr, pipe } from "effect";

import { outcomeOf, Results, resultsLayer } from "#/measure-documents/index.ts";

/** @hime5 ocr-bench.invoice-rescore-command.rescore */
const rescore = Effect.gen(function* rescore() {
  const results = yield* Results;
  const documents = yield* results.documents;
  const details = yield* results.details;
  yield* results.writeSummary({
    outcomes: pipe(
      details,
      Arr.map((detail) => outcomeOf(detail)),
    ),
    documents,
  });
});

export const runInvoiceRescore = (): void => {
  runMainWith({ serviceName: "ocr-bench-invoice-rescore", services: resultsLayer })(rescore);
};

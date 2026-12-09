import { Effect, Schema } from "effect";

import { writeReport } from "#/output.ts";
import { spanCosts, spanSummary, spansInDirectories } from "#/time-spans/index.ts";

/** @hime5 work-metrics.span-report.span-row */
const SpanRow = Schema.Struct({
  kind: Schema.String,
  name: Schema.String,
  runs: Schema.Finite,
  totalSeconds: Schema.Finite,
  p50Seconds: Schema.Finite,
  p90Seconds: Schema.Finite,
  maxSeconds: Schema.Finite,
});

/** @hime5 work-metrics.span-report.note */
const NOTE =
  "totalSeconds adds up every span of that name, and a span that holds other spans counts their time again, so compare rows of the same kind.";

/** @internal */
export const reportSpans = Effect.fn("command.reportSpans")(function* reportSpans(
  input: Readonly<{ dir: readonly string[]; out: string; top: number; title: string }>,
) {
  const spans = yield* spansInDirectories(input.dir);
  const costs = spanCosts(spans);
  yield* writeReport({
    out: input.out,
    name: "spans",
    codec: Schema.Array(SpanRow),
    value: costs,
    summary: `## ${input.title}\n\n${NOTE}\n\n${spanSummary(input.top)(costs)}\n`,
  });
});

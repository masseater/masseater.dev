import { Array as Arr, Effect, Schema } from "effect";

import { writeReport } from "#/output.ts";
import {
  functionCosts,
  functionSummary,
  profilesInDirectories,
  spanCosts,
  spanSummary,
  spansInDirectories,
} from "#/time-spans/index.ts";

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

/** @hime5 work-metrics.span-report.function-row */
const FunctionRow = Schema.Struct({
  span: Schema.String,
  function: Schema.String,
  location: Schema.String,
  seconds: Schema.Finite,
  percentOfSpan: Schema.Finite,
});

/** @hime5 work-metrics.span-report.note */
const NOTE =
  "totalSeconds adds up every span of that name, and a span that holds other spans counts their time again, so compare rows of the same kind.";

/** @hime5 work-metrics.span-report.function-note */
const FUNCTION_NOTE =
  "seconds adds up the profile samples taken while the function was at the top of the stack and a span of that name was the innermost open span. (idle) is time the process waited, and (program) and (garbage collector) are time spent outside JavaScript.";

/** @internal */
export const reportSpans = Effect.fn(function* reportSpans(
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
  const samples = yield* profilesInDirectories(input.dir);
  if (Arr.isReadonlyArrayNonEmpty(samples)) {
    const functions = functionCosts(spans, samples);
    yield* writeReport({
      out: input.out,
      name: "functions",
      codec: Schema.Array(FunctionRow),
      value: functions,
      summary: `## Time per function\n\n${FUNCTION_NOTE}\n\n${functionSummary(input.top)(functions)}\n`,
    });
  }
});

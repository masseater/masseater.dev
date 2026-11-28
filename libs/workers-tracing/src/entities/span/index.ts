export { markedAt, missingOf, render, spanOf, traceIdsOf, traceOf } from "./lib/trace-tree.ts";
export type { ReceivedSpan } from "./lib/trace-tree.ts";
export {
  TraceRequest,
  UnreadableBody,
  bodyOf,
  logTraceRequest,
  spanCount,
  traceRequestOf,
} from "./model/otlp-spans.ts";
export { markCause, markFailed, recordStatus, requestSpans, traced } from "./model/span.ts";

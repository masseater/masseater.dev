import { Array as Arr, Effect, Random, Schema, String as Str, pipe } from "effect";

/** @hime5 lap.span.id-parts */
const ID_PARTS = 6;

/** @hime5 lap.span.part-limit */
const PART_LIMIT = 16_777_215;

/** @hime5 lap.span.hex-width */
const HEX_WIDTH = 6;

/** @hime5 lap.span.trace-id-length */
const TRACE_ID_LENGTH = 32;

/** @hime5 lap.span.span-id-length */
const SPAN_ID_LENGTH = 16;

/** @hime5 lap.span.from */
const FROM = 0;

/** @hime5 lap.span.kind-internal */
const KIND_INTERNAL = 1;

/** @hime5 lap.span.status-ok */
const STATUS_OK = 1;

/** @hime5 lap.span.status-error */
const STATUS_ERROR = 2;

/** @hime5 lap.span.success */
const SUCCESS = 0;

/** @hime5 lap.span.nanos-per-milli */
const NANOS_PER_MILLI = 1_000_000n;

/** @hime5 lap.span.hex-radix */
const HEX_RADIX = 16;

/** @hime5 lap.span.command-separator */
const COMMAND_SEPARATOR = " ";

/**
 * @hime5 lap.span.lap
 * @internal
 */
export type Lap = Readonly<{
  name: string;
  command: readonly string[];
  startMillis: number;
  endMillis: number;
  exitCode: number;
}>;

/** @hime5 lap.span.string-attribute */
type StringAttribute = Readonly<{ key: string; value: Readonly<{ stringValue: string }> }>;

/** @hime5 lap.span.int-attribute */
type IntAttribute = Readonly<{ key: string; value: Readonly<{ intValue: string }> }>;

/** @hime5 lap.span.span-ids */
type SpanIds = Readonly<{ traceId: string; spanId: string }>;

/** @hime5 lap.span.otlp-span */
type OtlpSpan = SpanIds &
  Readonly<{
    name: string;
    kind: number;
    startTimeUnixNano: string;
    endTimeUnixNano: string;
    attributes: readonly (StringAttribute | IntAttribute)[];
    status: Readonly<{ code: number }>;
  }>;

/** @hime5 lap.span.trace-document */
type TraceDocument = Readonly<{
  resourceSpans: readonly Readonly<{
    resource: Readonly<{ attributes: readonly StringAttribute[] }>;
    scopeSpans: readonly Readonly<{
      scope: Readonly<{ name: string }>;
      spans: readonly OtlpSpan[];
    }>[];
  }>[];
}>;

const stringAttribute = (key: string, value: string): StringAttribute => ({
  key,
  value: { stringValue: value },
});

const intAttribute = (key: string, value: number): IntAttribute => ({
  key,
  value: { intValue: String(value) },
});

const statusOf = (exitCode: number): number => {
  if (exitCode === SUCCESS) {
    return STATUS_OK;
  }
  return STATUS_ERROR;
};

const hexOf = (value: number): string => Str.padStart(HEX_WIDTH, "0")(value.toString(HEX_RADIX));

const randomHex = (length: number): Effect.Effect<string> =>
  Effect.all(Arr.replicate(Random.nextIntBetween(FROM, PART_LIMIT), ID_PARTS), {
    concurrency: 1,
  }).pipe(
    Effect.map((parts) => pipe(parts, Arr.map(hexOf), Arr.join(""), Str.slice(FROM, length))),
  );

const spanOf = (lap: Lap, ids: SpanIds): OtlpSpan => ({
  ...ids,
  name: lap.name,
  kind: KIND_INTERNAL,
  startTimeUnixNano: String(BigInt(lap.startMillis) * NANOS_PER_MILLI),
  endTimeUnixNano: String(BigInt(lap.endMillis) * NANOS_PER_MILLI),
  attributes: [
    stringAttribute("process.command_line", Arr.join(lap.command, COMMAND_SEPARATOR)),
    intAttribute("process.exit.code", lap.exitCode),
  ],
  status: { code: statusOf(lap.exitCode) },
});

const documentOf = (span: OtlpSpan): TraceDocument => ({
  resourceSpans: [
    {
      resource: { attributes: [stringAttribute("service.name", "lap")] },
      scopeSpans: [{ scope: { name: "lap" }, spans: [span] }],
    },
  ],
});

const encode = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @internal */
export const lapLine = Effect.fn(function* lapLine(lap: Lap) {
  const traceId = yield* randomHex(TRACE_ID_LENGTH);
  const spanId = yield* randomHex(SPAN_ID_LENGTH);
  const text = yield* encode(documentOf(spanOf(lap, { traceId, spanId })));
  return `${text}\n`;
});

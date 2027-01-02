import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Effect, Schema, String as Str } from "effect";
import { array, constant, integer, oneof, record, string } from "fast-check";

import { lapLine } from "./span.ts";

/** @hime5 lap.span.test.runs */
const RUNS = 100;

/** @hime5 lap.span.test.min-millis */
const MIN_MILLIS = 0;

/** @hime5 lap.span.test.success-exit */
const SUCCESS_EXIT = 0;

/** @hime5 lap.span.test.text-start */
const TEXT_START = 0;

/** @hime5 lap.span.test.min-length */
const MIN_LENGTH = 1;

/** @hime5 lap.span.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 lap.span.test.error-status */
const ERROR_STATUS = 1;

/** @hime5 lap.span.test.brace-length */
const BRACE_LENGTH = 1;

/** @hime5 lap.span.test.failure-exit */
const FAILURE_EXIT = 1;

/** @hime5 lap.span.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 lap.span.test.authority */
const AUTHORITY = "tools/lap/AGENTS.md, OTLP/JSON trace schema, and repository#2281";

/** @hime5 lap.span.test.max-name-length */
const MAX_NAME_LENGTH = 40;

/** @hime5 lap.span.test.max-arg-length */
const MAX_ARG_LENGTH = 20;

/** @hime5 lap.span.test.max-command-words */
const MAX_COMMAND_WORDS = 6;

/** @hime5 lap.span.test.max-start-millis */
const MAX_START_MILLIS = 4_000_000_000_000;

/** @hime5 lap.span.test.max-duration-millis */
const MAX_DURATION_MILLIS = 3_600_000;

/** @hime5 lap.span.test.min-negative-exit */
const MIN_NEGATIVE_EXIT = -128;

/** @hime5 lap.span.test.max-negative-exit */
const MAX_NEGATIVE_EXIT = -1;

/** @hime5 lap.span.test.max-positive-exit */
const MAX_POSITIVE_EXIT = 255;

/** @hime5 lap.span.test.kind-internal */
const KIND_INTERNAL = 1;

/** @hime5 lap.span.test.status-ok */
const STATUS_OK = 1;

/** @hime5 lap.span.test.status-error */
const STATUS_ERROR = 2;

/** @hime5 lap.span.test.trace-id-pattern */
const TRACE_ID_PATTERN = /^[0-9a-f]{32}$/u;

/** @hime5 lap.span.test.span-id-pattern */
const SPAN_ID_PATTERN = /^[0-9a-f]{16}$/u;

/** @hime5 lap.span.test.string-attribute */
const StringAttribute = Schema.Struct({
  key: Schema.String,
  value: Schema.Struct({ stringValue: Schema.String }),
});

/** @hime5 lap.span.test.int-attribute */
const IntAttribute = Schema.Struct({
  key: Schema.String,
  value: Schema.Struct({ intValue: Schema.String }),
});

/** @hime5 lap.span.test.otlp-status */
const OtlpStatus = Schema.Struct({ code: Schema.Finite });

/** @hime5 lap.span.test.otlp-span */
const OtlpSpan = Schema.Struct({
  traceId: Schema.String,
  spanId: Schema.String,
  name: Schema.String,
  kind: Schema.Finite,
  startTimeUnixNano: Schema.String,
  endTimeUnixNano: Schema.String,
  attributes: Schema.Tuple([StringAttribute, IntAttribute]),
  status: OtlpStatus,
});

/** @hime5 lap.span.test.otlp-resource */
const OtlpResource = Schema.Struct({
  attributes: Schema.Tuple([StringAttribute]),
});

/** @hime5 lap.span.test.otlp-scope */
const OtlpScope = Schema.Struct({ name: Schema.String });

/** @hime5 lap.span.test.otlp-scope-span */
const OtlpScopeSpan = Schema.Struct({
  scope: OtlpScope,
  spans: Schema.Tuple([OtlpSpan]),
});

/** @hime5 lap.span.test.otlp-resource-span */
const OtlpResourceSpan = Schema.Struct({
  resource: OtlpResource,
  scopeSpans: Schema.Tuple([OtlpScopeSpan]),
});

/** @hime5 lap.span.test.otlp-document */
const OtlpDocument = Schema.Struct({
  resourceSpans: Schema.Tuple([OtlpResourceSpan]),
});

const decodeDocument = Schema.decodeUnknownEffect(Schema.fromJsonString(OtlpDocument));

type DecodedDocument = typeof OtlpDocument.Type;

/** @hime5 lap.span.test.lap-history */
interface LapHistory {
  readonly name: string;
  readonly command: readonly string[];
  readonly startMillis: number;
  readonly durationMillis: number;
  readonly exitCode: number;
}

/** @hime5 lap.span.test.lap-plan */
interface LapPlan {
  readonly name: string;
  readonly command: readonly string[];
  readonly startMillis: number;
  readonly endMillis: number;
  readonly exitCode: number;
}

/** @hime5 lap.span.test.field-check */
interface FieldCheck {
  readonly observations: readonly Observation[];
  readonly checkpoint: string;
  readonly law: string;
  readonly expected: unknown;
}

const observedAt = (observations: readonly Observation[], checkpoint: string): unknown => {
  for (const entry of observations) {
    if (entry.checkpoint === checkpoint) {
      return entry.value;
    }
  }
  return { missingCheckpoint: checkpoint };
};

const checkField = ({ observations, checkpoint, law, expected }: FieldCheck): Verdict =>
  differs(checkpoint, law, observedAt(observations, checkpoint), expected) ?? pass;

const combineVerdicts = (verdicts: readonly Verdict[]): Verdict => {
  for (const verdict of verdicts) {
    if (verdict.kind === "violation") {
      return verdict;
    }
  }
  return pass;
};

const millisToNanosString = (millis: number): string => {
  if (millis === MIN_MILLIS) {
    return "0";
  }
  return `${String(millis)}000000`;
};

const statusCodeFor = (exitCode: number): number => {
  if (exitCode === SUCCESS_EXIT) {
    return STATUS_OK;
  }
  return STATUS_ERROR;
};

const statusStateFor = (exitCode: number): string => {
  if (exitCode === SUCCESS_EXIT) {
    return "status-ok";
  }
  return "status-error";
};

const ensureNonZero = (exitCode: number): number => {
  if (exitCode === SUCCESS_EXIT) {
    return ERROR_STATUS;
  }
  return exitCode;
};

const recordDecoded = (
  decoded: DecodedDocument,
  observe: (checkpoint: string, value: unknown) => void,
): void => {
  const [resourceSpan] = decoded.resourceSpans;
  const [serviceAttr] = resourceSpan.resource.attributes;
  const [scopeSpan] = resourceSpan.scopeSpans;
  const [span] = scopeSpan.spans;
  const [commandAttr, exitCodeAttr] = span.attributes;

  observe("envelope", {
    serviceNameKey: serviceAttr.key,
    serviceName: serviceAttr.value.stringValue,
    scopeName: scopeSpan.scope.name,
  });
  observe("ids", {
    traceIdValid: TRACE_ID_PATTERN.test(span.traceId),
    spanIdValid: SPAN_ID_PATTERN.test(span.spanId),
  });
  observe("span", {
    name: span.name,
    kind: span.kind,
    startTimeUnixNano: span.startTimeUnixNano,
    endTimeUnixNano: span.endTimeUnixNano,
    commandKey: commandAttr.key,
    commandLine: commandAttr.value.stringValue,
    exitCodeKey: exitCodeAttr.key,
    exitCodeIntValue: exitCodeAttr.value.intValue,
    statusCode: span.status.code,
  });
};

const driveLapLine = Effect.fn(function* driveLapLine(
  plan: LapPlan,
  observe: (checkpoint: string, value: unknown) => void,
) {
  const line = yield* lapLine(plan);
  const body = Str.slice(TEXT_START, -BRACE_LENGTH)(line);
  observe("framing", {
    endsWithNewline: Str.endsWith("\n")(line),
    singleLine: !Str.includes("\n")(body),
  });
  const decoded = yield* decodeDocument(body);
  recordDecoded(decoded, observe);
});

/** @hime5 lap.span.test.history-arb */
const lapHistoryArb = record<LapHistory>({
  name: string({ minLength: MIN_LENGTH, maxLength: MAX_NAME_LENGTH }),
  command: array(string({ minLength: MIN_LENGTH, maxLength: MAX_ARG_LENGTH }), {
    minLength: MIN_LENGTH,
    maxLength: MAX_COMMAND_WORDS,
  }),
  startMillis: integer({ min: MIN_MILLIS, max: MAX_START_MILLIS }),
  durationMillis: integer({ min: MIN_MILLIS, max: MAX_DURATION_MILLIS }),
  exitCode: oneof(
    constant(SUCCESS_EXIT),
    integer({ min: FAILURE_EXIT, max: MAX_POSITIVE_EXIT }),
    integer({ min: MIN_NEGATIVE_EXIT, max: MAX_NEGATIVE_EXIT }),
  ),
});

oracleProperty({
  id: "lap.record-lap.span.lap-line",
  owns: ["src/record-lap/span.ts#lapLine"],
  law: {
    statement:
      "lapLine encodes any Lap into one newline-terminated OTLP/JSON trace line with service and scope named lap, valid lowercase hex traceId (32) and spanId (16), exact nanosecond timestamps, space-joined command line, decimal exit code attribute, and OK status iff exitCode is 0.",
    authority: AUTHORITY,
    limits:
      "Evaluated on generated non-empty lap names, command word arrays, non-negative millisecond timestamps, and zero/non-zero integer exit codes.",
  },
  histories: {
    arbitrary: lapHistoryArb,
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
    states: ["status-ok", "status-error"],
    constructed: [
      {
        name: "zero-exit-code",
        enters: ["status-ok"],
        build: (base): LapHistory => ({ ...base, exitCode: SUCCESS_EXIT }),
      },
      {
        name: "nonzero-exit-code",
        enters: ["status-error"],
        build: (base): LapHistory => ({ ...base, exitCode: ensureNonZero(base.exitCode) }),
      },
    ],
  },
  resolve: (history): LapPlan => ({
    name: history.name,
    command: history.command,
    startMillis: history.startMillis,
    endMillis: history.startMillis + history.durationMillis,
    exitCode: history.exitCode,
  }),
  reached: (plan) => [statusStateFor(plan.exitCode)],
  model: (plan) => ({
    framing: {
      endsWithNewline: true,
      singleLine: true,
    },
    envelope: {
      serviceNameKey: "service.name",
      serviceName: "lap",
      scopeName: "lap",
    },
    ids: {
      traceIdValid: true,
      spanIdValid: true,
    },
    span: {
      name: plan.name,
      kind: KIND_INTERNAL,
      startTimeUnixNano: millisToNanosString(plan.startMillis),
      endTimeUnixNano: millisToNanosString(plan.endMillis),
      commandKey: "process.command_line",
      commandLine: Arr.join(plan.command, " "),
      exitCodeKey: "process.exit.code",
      exitCodeIntValue: String(plan.exitCode),
      statusCode: statusCodeFor(plan.exitCode),
    },
  }),
  driver: (plan, observe) => Effect.runPromise(driveLapLine(plan, observe)),
  check: (_plan, observations, expected) =>
    combineVerdicts([
      checkField({
        observations,
        checkpoint: "framing",
        law: "otlp-jsonl-framing",
        expected: expected.framing,
      }),
      checkField({
        observations,
        checkpoint: "envelope",
        law: "otlp-resource-and-scope",
        expected: expected.envelope,
      }),
      checkField({
        observations,
        checkpoint: "ids",
        law: "otlp-hex-ids",
        expected: expected.ids,
      }),
      checkField({
        observations,
        checkpoint: "span",
        law: "otlp-span-fields-and-status",
        expected: expected.span,
      }),
    ]),
});

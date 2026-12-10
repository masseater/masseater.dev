import { INTERNAL_ERROR } from "@modelcontextprotocol/client";
import {
  Array as Arr,
  Effect,
  Match,
  Option,
  Order,
  Predicate,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { attemptsOf } from "#/probe-tools/arguments.ts";
import type { Outcome } from "#/probe-tools/outcome.ts";

/** @hime5 monkey-test.portal-calls.hint */
const Hint = Schema.optional(Schema.Boolean);

/** @hime5 monkey-test.portal-calls.read-only */
const ReadOnly = Schema.Struct({ readOnlyHint: Hint });

/** @hime5 monkey-test.portal-calls.tool-shape */
const ToolShape = Schema.Struct({
  name: Schema.String,
  inputSchema: Schema.Unknown,
  annotations: Schema.optional(ReadOnly),
});

/** @hime5 monkey-test.portal-calls.reported-call */
const ReportedCall = Schema.Struct({
  kind: Schema.Literals(["answered", "error", "timeout"]),
  message: Schema.optional(Schema.String),
});

/** @hime5 monkey-test.portal-calls.portal-tools-json */
export const PortalToolsJson = ToolShape.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 monkey-test.portal-calls.reported-json */
export const ReportedJson = ReportedCall.pipe(Schema.Array, Schema.fromJsonString);

/** @hime5 monkey-test.portal-calls.calls-json */
export const CallsJson = Schema.Unknown.pipe(Schema.Array, Schema.fromJsonString);

export type PortalTool = typeof ToolShape.Type;

export type Reported = typeof ReportedCall.Type;

/** @hime5 monkey-test.portal-calls.portal-call */
export type PortalCall = Readonly<{ tool: string; label: string; arguments: unknown }>;

/** @hime5 monkey-test.portal-calls.shortest-repeated */
const SHORTEST_REPEATED = 1000;

/** @hime5 monkey-test.portal-calls.one-character */
const ONE_CHARACTER = 1;

/** @hime5 monkey-test.portal-calls.server-error */
const SERVER_ERROR = /HTTP 5\d\d|internal error|-32603|[A-Z]+_ERROR \(code = \d+\)/iu;

/** @hime5 monkey-test.portal-calls.output-violation */
const OUTPUT_VIOLATION = /^Output validation error|^Tool ".+" not found/u;

/** @hime5 monkey-test.portal-calls.fields */
type Fields = Readonly<Record<string, unknown>>;

const withoutFirstCharacter = (text: string): string =>
  pipe(text, Str.replaceAll(Str.takeLeft(text, ONE_CHARACTER), ""));

const isRepeatedChar = (text: string): boolean =>
  text.length > SHORTEST_REPEATED && Str.isEmpty(withoutFirstCharacter(text));

const packed = (value: unknown): unknown => {
  if (Predicate.isString(value) && isRepeatedChar(value)) {
    return { $repeat: Str.takeLeft(value, ONE_CHARACTER), times: value.length };
  }
  if (Arr.isArray(value)) {
    return pipe(value, Arr.map(packed));
  }
  if (Predicate.isObject(value)) {
    return pipe(value as Fields, Rec.map(packed));
  }
  return value;
};

const isReadOnly = (tool: PortalTool): boolean =>
  pipe(
    Option.fromNullishOr(tool.annotations),
    Option.flatMap((annotations) => Option.fromNullishOr(annotations.readOnlyHint)),
    Option.contains(true),
  );

const isServedBy =
  (servers: readonly string[]) =>
  (tool: PortalTool): boolean =>
    pipe(
      servers,
      Arr.some((server) => pipe(tool.name, Str.startsWith(`${server}_`))),
    );

const callsOfTool = Effect.fn("monkey.portal.tool")(function* callsOfTool(
  input: Readonly<{ tool: PortalTool; seed: number }>,
) {
  const attempts = yield* attemptsOf({ schema: input.tool.inputSchema, seed: input.seed });
  return pipe(
    attempts,
    Arr.map((attempt): PortalCall => ({
      tool: input.tool.name,
      label: attempt.label,
      arguments: packed(attempt.arguments),
    })),
  );
});

export const portalCallsOf = Effect.fn("monkey.portal.calls")(function* portalCallsOf(
  input: Readonly<{ tools: readonly PortalTool[]; servers: readonly string[]; seed: number }>,
) {
  const chosen = pipe(
    input.tools,
    Arr.filter(isReadOnly),
    Arr.filter(isServedBy(input.servers)),
    Arr.sortWith((tool) => tool.name, Order.String),
  );
  const calls = yield* Effect.forEach(chosen, (tool) => callsOfTool({ tool, seed: input.seed }), {
    concurrency: 1,
  });
  return Arr.flatten(calls);
});

const answeredError = (text: string): Outcome => ({ _tag: "Answered", isError: true, text });

const outcomeOfMessage = (message: string): Outcome =>
  Match.value(message).pipe(
    Match.when(
      (text) => OUTPUT_VIOLATION.test(text),
      (text): Outcome => ({ _tag: "Contradicted", message: text }),
    ),
    Match.when(
      (text) => SERVER_ERROR.test(text),
      (text): Outcome => ({ _tag: "Refused", code: INTERNAL_ERROR, message: text }),
    ),
    Match.orElse(answeredError),
  );

export const outcomeOfReported = (reported: Reported): Outcome =>
  Match.value(reported.kind).pipe(
    Match.when("answered", (): Outcome => ({ _tag: "Answered", isError: false, text: "" })),
    Match.when("timeout", (): Outcome => ({ _tag: "TimedOut" })),
    Match.when("error", () =>
      Option.fromNullishOr(reported.message).pipe(
        Option.getOrElse(() => ""),
        outcomeOfMessage,
      ),
    ),
    Match.exhaustive,
  );

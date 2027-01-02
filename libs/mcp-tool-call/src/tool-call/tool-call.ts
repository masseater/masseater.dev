import type { CallToolResult } from "@modelcontextprotocol/server";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Layer, Match, Option, Predicate, Schema, pipe } from "effect";

/** @hime5 mcp-tool-call.tool-call.error-tag-meta */
export const ERROR_TAG_META = "dev.masseater/error-tag";

/** @hime5 mcp-tool-call.tool-call.result-count-meta */
export const RESULT_COUNT_META = "dev.masseater/result-count";

/** @hime5 mcp-tool-call.tool-call.failure-text */
export type FailureText = Readonly<{ errorTag: string; text: string }>;

export type Counted<Value> = Readonly<{ count: (value: Value) => number }>;

/** @hime5 mcp-tool-call.tool-call.tool-outcome */
type ToolOutcome =
  | Readonly<{
      status: "ok";
      resultCount: number;
      text: string;
      structured: Option.Option<Record<string, unknown>>;
    }>
  | (FailureText & Readonly<{ status: "error" }>);

export type Describe<Failure> = Readonly<{ describe: (failure: Failure) => FailureText }>;

export type ToolRunner<Failure, Services> = <Value>(
  counted: Counted<Value>,
) => (effect: Effect.Effect<Value, Failure, Services>) => Promise<CallToolResult>;

export type ToolCalls<Failure> = Readonly<{
  runToolIn: <Services>(services: Layer.Layer<Services>) => ToolRunner<Failure, Services>;
  runTool: ToolRunner<Failure, never>;
}>;

/** @hime5 mcp-tool-call.tool-call.sole-result */
const SOLE_RESULT = 1;

/** @hime5 mcp-tool-call.tool-call.no-project */
export const NO_PROJECT = "";

export const noProject = (): typeof NO_PROJECT => NO_PROJECT;

/** @hime5 mcp-tool-call.tool-call.write */
export const WRITE = { readOnlyHint: false, destructiveHint: false, openWorldHint: false };

export const writeHints = (): typeof WRITE => WRITE;

/** @hime5 mcp-tool-call.tool-call.overwrite */
export const OVERWRITE = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };

export const overwriteHints = (): typeof OVERWRITE => OVERWRITE;

/** @hime5 mcp-tool-call.tool-call.read-only */
export const READ_ONLY = { readOnlyHint: true, openWorldHint: false };

export const readOnlyHints = (): typeof READ_ONLY => READ_ONLY;

export const one = (): number => SOLE_RESULT;

export const encodeJson = (value: unknown): Effect.Effect<string> =>
  Schema.encodeUnknownEffect(Schema.fromJsonString(Schema.Unknown))(value).pipe(Effect.orDie);

const textOf = (value: unknown): Effect.Effect<string> =>
  Option.match(Option.liftPredicate(value, Predicate.isString), {
    onNone: () => encodeJson(value),
    onSome: Effect.succeed,
  });

/** @hime5 mcp-tool-call.tool-call.json-record */
const JsonRecord = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

const structuredOf = (value: unknown, text: string): Option.Option<Record<string, unknown>> =>
  pipe(
    Option.liftPredicate(value, Predicate.isObject),
    Option.flatMap(() => Schema.decodeOption(JsonRecord)(text)),
  );

const toOutcome =
  <Failure>(describe: Describe<Failure>["describe"]) =>
  <Value>(count: (value: Value) => number) =>
  <Services>(
    effect: Effect.Effect<Value, Failure, Services>,
  ): Effect.Effect<ToolOutcome, never, Services> =>
    Effect.matchEffect(effect, {
      onFailure: (failure) => Effect.succeed({ status: "error" as const, ...describe(failure) }),
      onSuccess: (value) =>
        textOf(value).pipe(
          Effect.map((text) => ({
            status: "ok" as const,
            resultCount: count(value),
            text,
            structured: structuredOf(value, text),
          })),
        ),
    });

const toResult = (outcome: ToolOutcome): CallToolResult =>
  Match.value(outcome).pipe(
    Match.discriminatorsExhaustive("status")({
      ok: ({ text, resultCount, structured }) => ({
        content: [{ type: "text" as const, text }],
        ...Option.match(structured, {
          onNone: () => ({}),
          onSome: (structuredContent) => ({ structuredContent }),
        }),
        isError: false,
        _meta: { [RESULT_COUNT_META]: resultCount },
      }),
      error: ({ text, errorTag }) => ({
        content: [{ type: "text" as const, text }],
        isError: true,
        _meta: { [ERROR_TAG_META]: errorTag },
      }),
    }),
  );

const runToolInOf =
  <Failure>({ describe }: Describe<Failure>) =>
  <Services>(services: Layer.Layer<Services>): ToolRunner<Failure, Services> =>
  <Value>({ count }: Counted<Value>) =>
  (effect: Effect.Effect<Value, Failure, Services>): Promise<CallToolResult> =>
    effect.pipe(toOutcome(describe)(count), Effect.map(toResult), runner(services));

export const toolCalls = <Failure>(describe: Describe<Failure>): ToolCalls<Failure> => {
  const runToolIn = runToolInOf<Failure>(describe);
  return { runToolIn, runTool: runToolIn(Layer.empty) };
};

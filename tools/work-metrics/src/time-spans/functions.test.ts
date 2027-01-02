import type { profilesInFile } from "@r_masseater/workers-otel/vitest-otlp/collector-files";
import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";
import type { Effect } from "effect";
import { constantFrom, integer, record, uniqueArray } from "fast-check";

import { functionCosts, functionSummary } from "./functions.ts";
import type { FunctionCost } from "./functions.ts";
import type { TimedSpan } from "./spans.ts";

type ProfileFrame = Effect.Success<ReturnType<typeof profilesInFile>>[number]["frames"][number];
type ReceivedProfileSample = Effect.Success<ReturnType<typeof profilesInFile>>[number];

/** @hime5 work-metrics.functions.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.functions.test.lowest-index */
const LOWEST_INDEX = 0;

/** @hime5 work-metrics.functions.test.min-exponent */
const MIN_EXPONENT = 0;

/** @hime5 work-metrics.functions.test.min-stacks */
const MIN_STACKS = 0;

/** @hime5 work-metrics.functions.test.rank-offset */
const RANK_OFFSET = 1;

/** @hime5 work-metrics.functions.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.functions.test.rows-per-group */
const ROWS_PER_GROUP = 1;

/** @hime5 work-metrics.functions.test.base */
const BASE = 2;

/** @hime5 work-metrics.functions.test.tick-nanos */
const TICK_NANOS = 10_000_000;

/** @hime5 work-metrics.functions.test.nanos-per-second */
const NANOS_PER_SECOND = 1_000_000_000;

/** @hime5 work-metrics.functions.test.percent */
const PERCENT = 100;

/** @hime5 work-metrics.functions.test.digits */
const DIGITS = 1;

/** @hime5 work-metrics.functions.test.max-exponent */
const MAX_EXPONENT = 20;

/** @hime5 work-metrics.functions.test.max-samples */
const MAX_SAMPLES = 12;

/** @hime5 work-metrics.functions.test.summary-top */
const SUMMARY_TOP = 2;

/** @hime5 work-metrics.functions.test.rows-per-section */
const ROWS_PER_SECTION = 5;

/** @hime5 work-metrics.functions.test.table-head-lines */
const TABLE_HEAD_LINES = 2;

/** @hime5 work-metrics.functions.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.functions.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md";

/** @hime5 work-metrics.functions.test.sample-unit */
const SAMPLE_UNIT = "nanoseconds";

/** @hime5 work-metrics.functions.test.no-span */
const NO_SPAN = "(no span)";

/** @hime5 work-metrics.functions.test.anonymous */
const ANONYMOUS = "(anonymous)";

/** @hime5 work-metrics.functions.test.span-variant */
type SpanVariant = "a1" | "b2" | "gone" | "none";

/** @hime5 work-metrics.functions.test.unit-variant */
type UnitVariant = "nanoseconds" | "count";

/** @hime5 work-metrics.functions.test.sample-spec */
type SampleSpec = Readonly<{
  span: SpanVariant;
  stack: number;
  unit: UnitVariant;
  exponent: number;
}>;

/** @hime5 work-metrics.functions.test.charged */
type Charged = Readonly<{ span: string; function: string; location: string; seconds: number }>;

/** @hime5 work-metrics.functions.test.expected */
type ExpectedFunctions = Readonly<{
  rows: readonly FunctionCost[];
  headings: readonly string[];
  tableLines: number;
}>;

const SPANS: readonly TimedSpan[] = [
  { spanId: "a1", name: "checkAll", startTimeUnixNano: "0", endTimeUnixNano: "1", attributes: {} },
  {
    spanId: "b2",
    name: "loadProject",
    startTimeUnixNano: "0",
    endTimeUnixNano: "1",
    attributes: {},
  },
];

const SPAN_NAMES: Readonly<Record<SpanVariant, string>> = {
  a1: "checkAll",
  b2: "loadProject",
  gone: NO_SPAN,
  none: NO_SPAN,
};

/** @hime5 work-metrics.functions.test.stack */
type Stack = Readonly<{ frames: readonly ProfileFrame[]; leafLocation: string }>;

const STACKS: readonly Stack[] = [
  { frames: [], leafLocation: "" },
  {
    frames: [{ name: "readSync", file: "node:fs", line: 12, startLine: 10 }],
    leafLocation: "node:fs:12",
  },
  {
    frames: [{ name: "readSync", file: "node:fs", line: 30, startLine: 10 }],
    leafLocation: "node:fs:30",
  },
  {
    frames: [
      { name: "", file: "file:///repo/src/check.ts", line: 40, startLine: 38 },
      { name: "checkAll", file: "file:///repo/src/check.ts", line: 9, startLine: 5 },
    ],
    leafLocation: "/repo/src/check.ts:40",
  },
  {
    frames: [{ name: "walk", file: "file:///repo/src/walk.ts", line: 7, startLine: 3 }],
    leafLocation: "/repo/src/walk.ts:7",
  },
  {
    frames: [
      {
        name: "decode",
        file: "file:///repo/node_modules/.pnpm/effect@4.2.1_patch_hash=ab/node_modules/effect/dist/Schema.js",
        line: 5,
        startLine: 1,
      },
    ],
    leafLocation: "effect/dist/Schema.js:5",
  },
  { frames: [{ name: "(idle)", file: "", line: 0, startLine: 0 }], leafLocation: "" },
  { frames: [{ name: "(program)", file: "", line: 0, startLine: 0 }], leafLocation: "" },
  {
    frames: [{ name: "(garbage collector)", file: "", line: 0, startLine: 0 }],
    leafLocation: "",
  },
];

const stackAt = (spec: SampleSpec): Option.Option<Stack> => Arr.get(STACKS, spec.stack);

const stackOf = (spec: SampleSpec): readonly ProfileFrame[] =>
  pipe(
    stackAt(spec),
    Option.map((stack) => stack.frames),
    Option.getOrElse(() => []),
  );

const valueOf = (spec: SampleSpec): number => TICK_NANOS * BASE ** spec.exponent;

const toSample = (spec: SampleSpec): ReceivedProfileSample => {
  const sample = {
    type: "wall",
    unit: spec.unit,
    value: valueOf(spec),
    frames: stackOf(spec),
    resource: {},
    scope: { name: "work-metrics.test" },
  };
  if (spec.span === "none") {
    return sample;
  }
  return { ...sample, spanId: spec.span };
};

const nonEmpty = (text: string): Option.Option<string> =>
  pipe(text, Option.liftPredicate(Str.isNonEmpty));

const chargedOf = (spec: SampleSpec): readonly Charged[] =>
  pipe(
    stackAt(spec),
    Option.filter(() => spec.unit === SAMPLE_UNIT),
    Option.flatMap((stack) =>
      pipe(
        Arr.head(stack.frames),
        Option.map((leaf) => ({
          span: SPAN_NAMES[spec.span],
          function: Option.getOrElse(nonEmpty(leaf.name), () => ANONYMOUS),
          location: stack.leafLocation,
          seconds: valueOf(spec) / NANOS_PER_SECOND,
        })),
      ),
    ),
    Option.toArray,
  );

const roundTenths = (value: number): number => Number(value.toFixed(DIGITS));

const groupsOf = (
  entries: readonly Charged[],
  keyOf: (entry: Charged) => string,
): readonly (readonly Charged[])[] => {
  const groups = new Map<string, Charged[]>();
  for (const entry of entries) {
    groups.getOrInsertComputed(keyOf(entry), () => []).push(entry);
  }
  return [...groups.values()];
};

const secondsOf = (entries: readonly Charged[]): number =>
  Num.sumAll(
    pipe(
      entries,
      Arr.map((entry) => entry.seconds),
    ),
  );

const bySecondsDescending = Order.flip(
  Order.mapInput(Num.Order, (entries: readonly Charged[]) => secondsOf(entries)),
);

const rowsOfSpan = (entries: readonly Charged[]): readonly FunctionCost[] => {
  const total = secondsOf(entries);
  const groups = groupsOf(entries, (entry) => `${entry.function}@${entry.location}`);
  return pipe(
    Arr.sort(groups, bySecondsDescending),
    Arr.flatMap((group) =>
      pipe(
        Arr.head(group),
        Option.map((first) => ({
          span: first.span,
          function: first.function,
          location: first.location,
          seconds: roundTenths(secondsOf(group)),
          percentOfSpan: roundTenths((secondsOf(group) / total) * PERCENT),
        })),
        Option.toArray,
      ),
    ),
  );
};

const tableLinesOf = (rows: readonly FunctionCost[]): number =>
  TABLE_HEAD_LINES + Math.min(rows.length, ROWS_PER_SECTION);

const modelFunctions = (specs: readonly SampleSpec[]): ExpectedFunctions => {
  const charged = pipe(specs, Arr.flatMap(chargedOf));
  const spans = pipe(
    Arr.sort(
      groupsOf(charged, (entry) => entry.span),
      bySecondsDescending,
    ),
    Arr.map(rowsOfSpan),
  );
  const shown = Arr.take(spans, SUMMARY_TOP);
  return {
    rows: Arr.flatten(spans),
    headings: pipe(
      shown,
      Arr.flatMap((rows) => Arr.take(rows, ROWS_PER_GROUP)),
      Arr.map((row) => `### ${row.span}`),
    ),
    tableLines: Num.sumAll(pipe(shown, Arr.map(tableLinesOf))),
  };
};

const linesStartingWith =
  (prefix: string) =>
  (markdown: string): readonly string[] =>
    pipe(markdown, Str.split("\n"), Arr.filter(Str.startsWith(prefix)));

const observedAt = (observations: readonly Observation[], checkpoint: string): unknown => {
  for (const entry of observations) {
    if (entry.checkpoint === checkpoint) {
      return entry.value;
    }
  }
  return { missingCheckpoint: checkpoint };
};

const checkResult = (
  observations: readonly Observation[],
  law: string,
  expected: unknown,
): Verdict => differs("result", law, observedAt(observations, "result"), expected) ?? pass;

/** @hime5 work-metrics.functions.test.sample-spec-arb */
const sampleSpecArb = record({
  span: constantFrom<SpanVariant>("a1", "b2", "gone", "none"),
  stack: integer({ min: LOWEST_INDEX, max: STACKS.length - RANK_OFFSET }),
  unit: constantFrom<UnitVariant>("nanoseconds", "count"),
  exponent: integer({ min: MIN_EXPONENT, max: MAX_EXPONENT }),
});

oracleProperty({
  id: "work-metrics.functions.leaf-time-per-span",
  owns: [
    "src/time-spans/functions.ts#functionCosts",
    "src/time-spans/functions.ts#functionSummary",
  ],
  law: {
    statement:
      "functionCosts charges each nanosecond profile sample to the function and location of its innermost frame under the span its span id names, writing a file URL as its path and a file under node_modules as the part below the last node_modules directory, or (no span) when the id is missing or unknown, names unnamed frames (anonymous), skips other units and empty stacks, sums seconds per span and function, orders spans by total and functions by seconds, both descending, with each function's percent of its span, and functionSummary prints the top spans as sections of at most five functions.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated samples whose durations are distinct powers of two, so no two totals tie and the order of ties is not exercised.",
  },
  histories: {
    arbitrary: uniqueArray(sampleSpecArb, {
      selector: (spec) => spec.exponent,
      minLength: MIN_STACKS,
      maxLength: MAX_SAMPLES,
    }),
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
  },
  model: (specs) => modelFunctions(specs),
  driver: (specs, observe) => {
    const costs = functionCosts(SPANS, pipe(specs, Arr.map(toSample)));
    const summary = functionSummary(SUMMARY_TOP)(costs);
    observe("result", {
      rows: costs,
      headings: linesStartingWith("### ")(summary),
      tableLines: linesStartingWith("| ")(summary).length,
    });
  },
  check: (_specs, observations, expected) =>
    checkResult(observations, "leaf time per span and function, ordered and summarized", expected),
});

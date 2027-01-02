import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Option, Order, String as Str, pipe } from "effect";
import { array, constantFrom, integer, record } from "fast-check";

import { spanCosts, spanSummary } from "./spans.ts";
import type { SpanCost, TimedSpan } from "./spans.ts";

/** @hime5 work-metrics.spans.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.spans.test.no-duration */
const NO_DURATION = 0;

/** @hime5 work-metrics.spans.test.lowest-index */
const LOWEST_INDEX = 0;

/** @hime5 work-metrics.spans.test.min-spans */
const MIN_SPANS = 0;

/** @hime5 work-metrics.spans.test.tie-order */
const TIE_ORDER = 0;

/** @hime5 work-metrics.spans.test.neighbor-step */
const NEIGHBOR_STEP = 1;

/** @hime5 work-metrics.spans.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.spans.test.rank-offset */
const RANK_OFFSET = 1;

/** @hime5 work-metrics.spans.test.min-duration */
const MIN_DURATION = 1;

/** @hime5 work-metrics.spans.test.nanos-per-second */
const NANOS_PER_SECOND = 1_000_000_000;

/** @hime5 work-metrics.spans.test.start */
const START = 1_000_000_000_000;

/** @hime5 work-metrics.spans.test.percent */
const PERCENT = 100;

/** @hime5 work-metrics.spans.test.median */
const MEDIAN = 50;

/** @hime5 work-metrics.spans.test.tail */
const TAIL = 90;

/** @hime5 work-metrics.spans.test.digits */
const DIGITS = 1;

/** @hime5 work-metrics.spans.test.max-spans */
const MAX_SPANS = 10;

/** @hime5 work-metrics.spans.test.max-seconds */
const MAX_SECONDS = 300;

/** @hime5 work-metrics.spans.test.summary-top */
const SUMMARY_TOP = 3;

/** @hime5 work-metrics.spans.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.spans.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.spans.test.kind-variant */
type KindVariant = "task" | "action" | "step" | "queued" | "job" | "pipeline" | "span";

/** @hime5 work-metrics.spans.test.span-spec */
type SpanSpec = Readonly<{
  kind: KindVariant;
  baseName: string;
  shaVariant: string;
  seconds: number;
}>;

/** @hime5 work-metrics.spans.test.expected */
type ExpectedSpans = Readonly<{
  descending: boolean;
  rows: readonly SpanCost[];
  sectionCount: number;
}>;

const ATTRIBUTES_BY_KIND: Readonly<Record<KindVariant, Readonly<Record<string, unknown>>>> = {
  task: { "vp.task.command": "msch" },
  action: { "github.action.id": "act-1" },
  step: { "github.step.conclusion": "success" },
  queued: { "cicd.pipeline.task.run.id": "1" },
  job: { "cicd.pipeline.task.run.id": "2" },
  pipeline: { "cicd.pipeline.result": "success" },
  span: {},
};

const rawNameFor = (spec: SpanSpec): string => {
  if (spec.kind === "queued") {
    return `${spec.baseName} (queued)`;
  }
  if (spec.shaVariant === "") {
    return spec.baseName;
  }
  return `${spec.baseName}@${spec.shaVariant}`;
};

const normalizedNameFor = (spec: SpanSpec): string => {
  if (spec.kind === "queued") {
    return `${spec.baseName} (queued)`;
  }
  if (spec.shaVariant === "") {
    return spec.baseName;
  }
  return `${spec.baseName}@`;
};

const toTimedSpan = (spec: SpanSpec): TimedSpan => ({
  spanId: rawNameFor(spec),
  name: rawNameFor(spec),
  startTimeUnixNano: String(START),
  endTimeUnixNano: String(START + spec.seconds * NANOS_PER_SECOND),
  attributes: ATTRIBUTES_BY_KIND[spec.kind],
});

const nearestRank = (rank: number, values: readonly number[]): number => {
  const ordered = Arr.sort(values, Num.Order);
  const idx = Math.max(Math.ceil((rank / PERCENT) * ordered.length) - RANK_OFFSET, LOWEST_INDEX);
  return Option.getOrElse(Arr.get(ordered, idx), () => NO_DURATION);
};

const roundTenths = (value: number): number => Number(value.toFixed(DIGITS));

const isDescending = (values: readonly number[]): boolean => {
  for (let index = NEIGHBOR_STEP; index < values.length; index += NEIGHBOR_STEP) {
    const prev = Arr.get(values, index - NEIGHBOR_STEP);
    const curr = Arr.get(values, index);
    if (Option.isSome(prev) && Option.isSome(curr) && prev.value < curr.value) {
      return false;
    }
  }
  return true;
};

const byKindName = Order.mapInput(Str.Order, (cost: SpanCost) => `${cost.kind}:${cost.name}`);

const canonicalCosts = (costs: readonly SpanCost[]): readonly SpanCost[] =>
  Arr.sort(costs, byKindName);

const toSpanRow = (
  bucket: Readonly<{ kind: string; name: string; durations: readonly number[] }>,
): SpanCost => ({
  kind: bucket.kind,
  name: bucket.name,
  runs: bucket.durations.length,
  totalSeconds: roundTenths(Num.sumAll(bucket.durations)),
  p50Seconds: roundTenths(nearestRank(MEDIAN, bucket.durations)),
  p90Seconds: roundTenths(nearestRank(TAIL, bucket.durations)),
  maxSeconds: roundTenths(Math.max(NO_DURATION, ...bucket.durations)),
});

const modelSpanCosts = (specs: readonly SpanSpec[]): ExpectedSpans => {
  const grouped = new Map<string, { kind: string; name: string; durations: number[] }>();
  for (const spec of specs) {
    const name = normalizedNameFor(spec);
    const key = `${spec.kind}:${name}`;
    const bucket = grouped.getOrInsertComputed(key, () => ({
      kind: spec.kind,
      name,
      durations: [],
    }));
    bucket.durations.push(spec.seconds);
  }
  const rows = pipe([...grouped.values()], Arr.map(toSpanRow));
  const distinctKinds = new Set(
    pipe(
      rows,
      Arr.map((row) => row.kind),
    ),
  );
  return { descending: true, rows: canonicalCosts(rows), sectionCount: distinctKinds.size };
};

const countSections = (markdown: string): number => {
  if (markdown === "") {
    return TIE_ORDER;
  }
  return pipe(
    markdown,
    Str.split("\n"),
    Arr.filter((line) => Str.startsWith("### ")(line)),
    Arr.length,
  );
};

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

/** @hime5 work-metrics.spans.test.span-spec-arb */
const spanSpecArb = record({
  kind: constantFrom<KindVariant>("task", "action", "step", "queued", "job", "pipeline", "span"),
  baseName: constantFrom("Run actions/cache/restore", "app#check", "shard (2)"),
  shaVariant: constantFrom(
    "",
    "55cc8345863c7cc4c66a329aec7e433d2d1c52a9",
    "0123456789abcdef0123456789abcdef01234567",
  ),
  seconds: integer({ min: MIN_DURATION, max: MAX_SECONDS }),
});

oracleProperty({
  id: "work-metrics.spans.classification-normalization-and-percentiles",
  owns: ["src/time-spans/spans.ts#spanCosts", "src/time-spans/spans.ts#spanSummary"],
  law: {
    statement:
      "spanCosts classifies spans by attribute/suffix precedence, strips pinned commit SHAs from names so pinned actions merge into one row, computes runs/total/p50/p90/max in descending totalSeconds order, and spanSummary emits one markdown section per kind.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated spans spanning all 7 kinds with optional 40-char commit SHAs and whole-second durations.",
  },
  histories: {
    arbitrary: array(spanSpecArb, { minLength: MIN_SPANS, maxLength: MAX_SPANS }),
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
  },
  model: (specs) => modelSpanCosts(specs),
  driver: (specs, observe) => {
    const timedSpans = pipe(specs, Arr.map(toTimedSpan));
    const costs = spanCosts(timedSpans);
    const summary = spanSummary(SUMMARY_TOP)(costs);
    const totals = pipe(
      costs,
      Arr.map((cost) => cost.totalSeconds),
    );
    observe("result", {
      descending: isDescending(totals),
      rows: canonicalCosts(costs),
      sectionCount: countSections(summary),
    });
  },
  check: (_specs, observations, expected) =>
    checkResult(
      observations,
      "span classification, SHA normalization, and percentile costs",
      expected,
    ),
});

import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Option, Order, String as Str, pipe } from "effect";
import { array, boolean, constantFrom, integer, record } from "fast-check";

import { workOf, workSummary } from "./work.ts";
import type { Event, ToolWork } from "./work.ts";

/** @hime5 work-metrics.work.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.work.test.no-tokens */
const NO_TOKENS = 0;

/** @hime5 work-metrics.work.test.no-calls */
const NO_CALLS = 0;

/** @hime5 work-metrics.work.test.no-duration */
const NO_DURATION = 0;

/** @hime5 work-metrics.work.test.no-cost */
const NO_COST = 0;

/** @hime5 work-metrics.work.test.min-events */
const MIN_EVENTS = 0;

/** @hime5 work-metrics.work.test.call-step */
const CALL_STEP = 1;

/** @hime5 work-metrics.work.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.work.test.neighbor-step */
const NEIGHBOR_STEP = 1;

/** @hime5 work-metrics.work.test.millis */
const MILLIS = 1000;

/** @hime5 work-metrics.work.test.cost-scale */
const COST_SCALE = 100;

/** @hime5 work-metrics.work.test.cost-digits */
const COST_DIGITS = 2;

/** @hime5 work-metrics.work.test.max-events */
const MAX_EVENTS = 12;

/** @hime5 work-metrics.work.test.max-tokens */
const MAX_TOKENS = 500;

/** @hime5 work-metrics.work.test.max-cents */
const MAX_CENTS = 200;

/** @hime5 work-metrics.work.test.max-millis */
const MAX_MILLIS = 5000;

/** @hime5 work-metrics.work.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.work.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.work.test.event-kind */
type EventKind = "request-body" | "request-attr" | "error" | "tool" | "noise";

/** @hime5 work-metrics.work.test.event-spec */
type EventSpec = Readonly<{
  kind: EventKind;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  costCents: number;
  durationMs: number;
  toolName: string;
  success: boolean;
}>;

/** @hime5 work-metrics.work.test.plan */
type WorkPlan = Readonly<{ session: string; events: readonly EventSpec[] }>;

/** @hime5 work-metrics.work.test.expected */
type ExpectedWork = Readonly<{
  session: string;
  requests: number;
  apiErrors: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheCreationTokens: number;
  costFixed: string;
  apiSeconds: number;
  toolsDescending: boolean;
  tools: readonly ToolWork[];
  summaryMentionsSession: boolean;
  summaryMentionsCost: boolean;
}>;

const requestAttrs = (spec: EventSpec): Readonly<Record<string, unknown>> => ({
  input_tokens: spec.inputTokens,
  output_tokens: spec.outputTokens,
  cache_read_tokens: spec.cacheReadTokens,
  cache_creation_tokens: spec.cacheCreationTokens,
  duration_ms: spec.durationMs,
});

const toolAttrs = (spec: EventSpec): Readonly<Record<string, unknown>> => {
  const base = { success: String(spec.success), duration_ms: spec.durationMs };
  if (spec.toolName === "") {
    return base;
  }
  return { ...base, tool_name: spec.toolName };
};

const toEvent = (spec: EventSpec): Event => {
  if (spec.kind === "request-body") {
    return {
      body: "claude_code.api_request",
      attributes: { ...requestAttrs(spec), cost_usd: String(spec.costCents / COST_SCALE) },
    };
  }
  if (spec.kind === "request-attr") {
    return {
      attributes: {
        ...requestAttrs(spec),
        "event.name": "api_request",
        cost_usd: spec.costCents / COST_SCALE,
      },
    };
  }
  if (spec.kind === "error") {
    return { body: "claude_code.api_error", attributes: {} };
  }
  if (spec.kind === "tool") {
    return { body: "claude_code.tool_result", attributes: toolAttrs(spec) };
  }
  return { body: "other.event", attributes: { duration_ms: spec.durationMs } };
};

const isMonotonicDescending = (values: readonly number[]): boolean => {
  for (let index = NEIGHBOR_STEP; index < values.length; index += NEIGHBOR_STEP) {
    const prev = Arr.get(values, index - NEIGHBOR_STEP);
    const curr = Arr.get(values, index);
    if (Option.isSome(prev) && Option.isSome(curr) && prev.value < curr.value) {
      return false;
    }
  }
  return true;
};

const byToolName = Order.mapInput(Str.Order, (entry: ToolWork) => entry.tool);

const canonicalTools = (tools: readonly ToolWork[]): readonly ToolWork[] =>
  Arr.sort(tools, byToolName);

const resolveToolName = (raw: string): string => {
  if (raw === "") {
    return "unknown";
  }
  return raw;
};

const accumulateTools = (
  events: readonly EventSpec[],
): ReadonlyMap<string, Readonly<{ calls: number; failures: number; millis: number }>> => {
  const byTool = new Map<string, { calls: number; failures: number; millis: number }>();
  for (const spec of events) {
    if (spec.kind === "tool") {
      const name = resolveToolName(spec.toolName);
      const entry = byTool.getOrInsertComputed(name, () => ({
        calls: NO_CALLS,
        failures: NO_CALLS,
        millis: NO_DURATION,
      }));
      entry.calls += CALL_STEP;
      if (!spec.success) {
        entry.failures += CALL_STEP;
      }
      entry.millis += spec.durationMs;
    }
  }
  return byTool;
};

const modelTools = (events: readonly EventSpec[]): readonly ToolWork[] => {
  const rows = pipe(
    [...accumulateTools(events).entries()],
    Arr.map(([tool, entry]): ToolWork => ({
      tool,
      calls: entry.calls,
      failures: entry.failures,
      seconds: entry.millis / MILLIS,
    })),
  );
  return canonicalTools(rows);
};

const isRequestSpec = (spec: EventSpec): boolean =>
  spec.kind === "request-body" || spec.kind === "request-attr";

const sumSpec = (events: readonly EventSpec[], pick: (spec: EventSpec) => number): number => {
  let total = NO_TOKENS;
  for (const spec of events) {
    total += pick(spec);
  }
  return total;
};

const modelWork = (plan: WorkPlan): ExpectedWork => {
  const reqs = pipe(plan.events, Arr.filter(isRequestSpec));
  const apiErrors = pipe(
    plan.events,
    Arr.filter((spec) => spec.kind === "error"),
    Arr.length,
  );
  const costUsd = sumSpec(reqs, (spec) => spec.costCents) / COST_SCALE;
  return {
    session: plan.session,
    requests: reqs.length,
    apiErrors,
    inputTokens: sumSpec(reqs, (spec) => spec.inputTokens),
    outputTokens: sumSpec(reqs, (spec) => spec.outputTokens),
    cacheReadTokens: sumSpec(reqs, (spec) => spec.cacheReadTokens),
    cacheCreationTokens: sumSpec(reqs, (spec) => spec.cacheCreationTokens),
    costFixed: costUsd.toFixed(COST_DIGITS),
    apiSeconds: sumSpec(reqs, (spec) => spec.durationMs) / MILLIS,
    toolsDescending: true,
    tools: modelTools(plan.events),
    summaryMentionsSession: true,
    summaryMentionsCost: true,
  };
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

/** @hime5 work-metrics.work.test.event-spec-arb */
const eventSpecArb = record({
  kind: constantFrom<EventKind>("request-body", "request-attr", "error", "tool", "noise"),
  inputTokens: integer({ min: NO_TOKENS, max: MAX_TOKENS }),
  outputTokens: integer({ min: NO_TOKENS, max: MAX_TOKENS }),
  cacheReadTokens: integer({ min: NO_TOKENS, max: MAX_TOKENS }),
  cacheCreationTokens: integer({ min: NO_TOKENS, max: MAX_TOKENS }),
  costCents: integer({ min: NO_COST, max: MAX_CENTS }),
  durationMs: integer({ min: NO_DURATION, max: MAX_MILLIS }),
  toolName: constantFrom("Bash", "Read", "Edit", ""),
  success: boolean(),
});

/** @hime5 work-metrics.work.test.work-plan-arb */
const workPlanArb = record({
  session: constantFrom("cse_alpha", "cse_beta", "cse_gamma"),
  events: array(eventSpecArb, { minLength: MIN_EVENTS, maxLength: MAX_EVENTS }),
});

oracleProperty({
  id: "work-metrics.work.session-aggregation-and-summary",
  owns: ["src/sum-claude-work/work.ts#workOf", "src/sum-claude-work/work.ts#workSummary"],
  law: {
    statement:
      "workOf aggregates API requests (by body or event.name), API errors, token counts, cost, duration, and per-tool call/failure/duration totals sorted descending by seconds while ignoring unrelated events, and workSummary renders the session id and fixed-decimal cost.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated single-session event streams with finite integer token, cent, and millisecond values.",
  },
  histories: { arbitrary: workPlanArb, runs: RUNS, fixedSeeds: FIXED_SEEDS },
  model: (plan) => modelWork(plan),
  driver: (plan, observe) => {
    const events = pipe(plan.events, Arr.map(toEvent));
    const work = workOf(plan.session)(events);
    const summary = workSummary([work]);
    const costFixed = work.costUsd.toFixed(COST_DIGITS);
    const toolSeconds = pipe(
      work.tools,
      Arr.map((entry) => entry.seconds),
    );
    observe("result", {
      session: work.session,
      requests: work.requests,
      apiErrors: work.apiErrors,
      inputTokens: work.inputTokens,
      outputTokens: work.outputTokens,
      cacheReadTokens: work.cacheReadTokens,
      cacheCreationTokens: work.cacheCreationTokens,
      costFixed,
      apiSeconds: work.apiSeconds,
      toolsDescending: isMonotonicDescending(toolSeconds),
      tools: canonicalTools(work.tools),
      summaryMentionsSession: pipe(summary, Str.includes(plan.session)),
      summaryMentionsCost: pipe(summary, Str.includes(costFixed)),
    });
  },
  check: (_plan, observations, expected) =>
    checkResult(observations, "Claude session work totals and summary formatting", expected),
});

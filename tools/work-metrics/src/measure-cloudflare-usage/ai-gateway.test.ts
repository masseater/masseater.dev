import { differs, oracleProperty, pass } from "@tanstack/oracles";
import type { Observation, Verdict } from "@tanstack/oracles";
import { Array as Arr, Number as Num, Order, String as Str, pipe } from "effect";
import { array, constantFrom, integer, record } from "fast-check";

import { aiGatewayMarkdown, summarizeAiGateway } from "./ai-gateway.ts";
import type { AiGatewayRow } from "./ai-gateway.ts";

/** @hime5 work-metrics.ai-gateway.test.runs */
const RUNS = 100;

/** @hime5 work-metrics.ai-gateway.test.no-requests */
const NO_REQUESTS = 0;

/** @hime5 work-metrics.ai-gateway.test.no-cost */
const NO_COST = 0;

/** @hime5 work-metrics.ai-gateway.test.no-rate */
const NO_RATE = 0;

/** @hime5 work-metrics.ai-gateway.test.min-rows */
const MIN_ROWS = 0;

/** @hime5 work-metrics.ai-gateway.test.sampled-seed */
const SAMPLED_SEED = 1;

/** @hime5 work-metrics.ai-gateway.test.cost-scale */
const COST_SCALE = 100;

/** @hime5 work-metrics.ai-gateway.test.percent-scale */
const PERCENT_SCALE = 100;

/** @hime5 work-metrics.ai-gateway.test.percent-digits */
const PERCENT_DIGITS = 1;

/** @hime5 work-metrics.ai-gateway.test.cost-digits */
const COST_DIGITS = 4;

/** @hime5 work-metrics.ai-gateway.test.max-rows */
const MAX_ROWS = 10;

/** @hime5 work-metrics.ai-gateway.test.max-requests */
const MAX_REQUESTS = 500;

/** @hime5 work-metrics.ai-gateway.test.max-cents */
const MAX_CENTS = 500;

/** @hime5 work-metrics.ai-gateway.test.fixed-seeds */
const FIXED_SEEDS: readonly number[] = [SAMPLED_SEED];

/** @hime5 work-metrics.ai-gateway.test.authority */
const AUTHORITY = "tools/work-metrics/AGENTS.md and repository#2281";

/** @hime5 work-metrics.ai-gateway.test.row-spec */
type RowSpec = Readonly<{
  gateway: string;
  model: string;
  requests: number;
  cachedRaw: number;
  costCents: number;
}>;

/** @hime5 work-metrics.ai-gateway.test.agg-entry */
type AggEntry = Readonly<{ key: string; requests: number; costCents: number }>;

/** @hime5 work-metrics.ai-gateway.test.expected */
type ExpectedAiGateway = Readonly<{
  totalRequests: number;
  totalCachedRequests: number;
  hitRateFixed: string;
  costFixed: string;
  gateways: readonly string[];
  models: readonly string[];
  markdownHasRequestsLine: boolean;
  markdownHasCostLine: boolean;
}>;

const toRow = (spec: RowSpec): AiGatewayRow => ({
  gateway: spec.gateway,
  model: spec.model,
  requests: spec.requests,
  cachedRequests: Math.min(spec.cachedRaw, spec.requests),
  estimatedCostUsd: spec.costCents / COST_SCALE,
});

const labelOf = (raw: string): string => {
  if (raw === "") {
    return "(none)";
  }
  return raw;
};

const byCostDesc = Order.flip(Order.mapInput(Num.Order, (entry: AggEntry) => entry.costCents));
const byReqDesc = Order.flip(Order.mapInput(Num.Order, (entry: AggEntry) => entry.requests));
const byKeyAsc = Order.mapInput(Str.Order, (entry: AggEntry) => entry.key);
const byAggOrder: Order.Order<AggEntry> = Order.combine(
  byCostDesc,
  Order.combine(byReqDesc, byKeyAsc),
);

const rankKeys = (
  specs: readonly RowSpec[],
  pick: (spec: RowSpec) => string,
): readonly string[] => {
  const sums = new Map<string, { requests: number; costCents: number }>();
  for (const spec of specs) {
    const key = labelOf(pick(spec));
    const entry = sums.getOrInsertComputed(key, () => ({
      requests: NO_REQUESTS,
      costCents: NO_COST,
    }));
    entry.requests += spec.requests;
    entry.costCents += spec.costCents;
  }
  const entries = Arr.map([...sums.entries()], ([key, value]): AggEntry => ({
    key,
    requests: value.requests,
    costCents: value.costCents,
  }));
  return pipe(
    Arr.sort(entries, byAggOrder),
    Arr.map((entry) => entry.key),
  );
};

const computeHitRate = (requests: number, cached: number): number => {
  if (requests > NO_REQUESTS) {
    return (cached / requests) * PERCENT_SCALE;
  }
  return NO_RATE;
};

const modelAiGateway = (specs: readonly RowSpec[]): ExpectedAiGateway => {
  let totalRequests = NO_REQUESTS;
  let totalCachedRequests = NO_REQUESTS;
  let totalCostCents = NO_COST;
  for (const spec of specs) {
    totalRequests += spec.requests;
    totalCachedRequests += Math.min(spec.cachedRaw, spec.requests);
    totalCostCents += spec.costCents;
  }
  const hitRate = computeHitRate(totalRequests, totalCachedRequests);
  const totalCostUsd = totalCostCents / COST_SCALE;
  return {
    totalRequests,
    totalCachedRequests,
    hitRateFixed: hitRate.toFixed(PERCENT_DIGITS),
    costFixed: totalCostUsd.toFixed(COST_DIGITS),
    gateways: rankKeys(specs, (spec) => spec.gateway),
    models: rankKeys(specs, (spec) => spec.model),
    markdownHasRequestsLine: true,
    markdownHasCostLine: true,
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

/** @hime5 work-metrics.ai-gateway.test.row-spec-arb */
const rowSpecArb = record({
  gateway: constantFrom("gw-main", "gw-batch", ""),
  model: constantFrom("claude-sonnet", "gemini-flash", ""),
  requests: integer({ min: NO_REQUESTS, max: MAX_REQUESTS }),
  cachedRaw: integer({ min: NO_REQUESTS, max: MAX_REQUESTS }),
  costCents: integer({ min: NO_COST, max: MAX_CENTS }),
});

oracleProperty({
  id: "work-metrics.ai-gateway.aggregation-ordering-and-markdown",
  owns: [
    "src/measure-cloudflare-usage/ai-gateway.ts#summarizeAiGateway",
    "src/measure-cloudflare-usage/ai-gateway.ts#aiGatewayMarkdown",
  ],
  law: {
    statement:
      "summarizeAiGateway sums requests, cached requests, and estimated cost, computes cache hit rate (0 when requests = 0), ranks gateway and model buckets by descending cost as shown to four decimals, so a total that floating-point addition leaves a hair below an equal one ties with it, then descending requests then ascending key with empty labels normalized to (none), and aiGatewayMarkdown formats fixed-precision summary lines.",
    authority: AUTHORITY,
    limits:
      "Evaluated over generated AI Gateway rows with integer request counts and cent-exact estimated costs.",
  },
  histories: {
    arbitrary: array(rowSpecArb, { minLength: MIN_ROWS, maxLength: MAX_ROWS }),
    runs: RUNS,
    fixedSeeds: FIXED_SEEDS,
  },
  model: (specs) => modelAiGateway(specs),
  driver: (specs, observe) => {
    const rows = pipe(specs, Arr.map(toRow));
    const report = summarizeAiGateway(rows);
    const markdown = aiGatewayMarkdown(report);
    const hitRateFixed = report.cacheHitRatePercent.toFixed(PERCENT_DIGITS);
    const costFixed = report.totalEstimatedCostUsd.toFixed(COST_DIGITS);
    const reqLine = `Requests: ${String(report.totalRequests)} (cached: ${String(report.totalCachedRequests)}, hit rate: ${hitRateFixed}%)`;
    const costLine = `Estimated cost: $${costFixed}`;
    observe("result", {
      totalRequests: report.totalRequests,
      totalCachedRequests: report.totalCachedRequests,
      hitRateFixed,
      costFixed,
      gateways: pipe(
        report.byGateway,
        Arr.map((bucket) => bucket.key),
      ),
      models: pipe(
        report.byModel,
        Arr.map((bucket) => bucket.key),
      ),
      markdownHasRequestsLine: pipe(markdown, Str.includes(reqLine)),
      markdownHasCostLine: pipe(markdown, Str.includes(costLine)),
    });
  },
  check: (_specs, observations, expected) =>
    checkResult(observations, "AI Gateway totals, ranking, and markdown formatting", expected),
});

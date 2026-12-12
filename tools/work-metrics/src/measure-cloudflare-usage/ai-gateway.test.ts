import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { aiGatewayMarkdown, summarizeAiGateway } from "./ai-gateway.ts";

/** @hime5 work-metrics.ai-gateway.test.req-a */
const REQ_A = 80;

/** @hime5 work-metrics.ai-gateway.test.cached-a */
const CACHED_A = 20;

/** @hime5 work-metrics.ai-gateway.test.cost-a */
const COST_A = 1.5;

/** @hime5 work-metrics.ai-gateway.test.req-b */
const REQ_B = 20;

/** @hime5 work-metrics.ai-gateway.test.cached-b */
const CACHED_B = 10;

/** @hime5 work-metrics.ai-gateway.test.cost-b */
const COST_B = 0.25;

/** @hime5 work-metrics.ai-gateway.test.req-c */
const REQ_C = 100;

/** @hime5 work-metrics.ai-gateway.test.cached-c */
const CACHED_C = 50;

/** @hime5 work-metrics.ai-gateway.test.cost-c */
const COST_C = 2;

/** @hime5 work-metrics.ai-gateway.test.expected-total-requests */
const EXPECTED_TOTAL_REQUESTS = 200;

/** @hime5 work-metrics.ai-gateway.test.expected-total-cached */
const EXPECTED_TOTAL_CACHED = 80;

/** @hime5 work-metrics.ai-gateway.test.expected-hit-rate */
const EXPECTED_HIT_RATE = 40;

/** @hime5 work-metrics.ai-gateway.test.expected-total-cost */
const EXPECTED_TOTAL_COST = 3.75;

/** @hime5 work-metrics.ai-gateway.test.precision */
const PRECISION = 6;

test("aggregates AI Gateway requests, cache hit rate, and estimated cost per gateway and model", () => {
  const report = summarizeAiGateway([
    {
      gateway: "gw-main",
      model: "claude-sonnet",
      requests: REQ_A,
      cachedRequests: CACHED_A,
      estimatedCostUsd: COST_A,
    },
    {
      gateway: "gw-main",
      model: "gemini-flash",
      requests: REQ_B,
      cachedRequests: CACHED_B,
      estimatedCostUsd: COST_B,
    },
    {
      gateway: "gw-batch",
      model: "claude-sonnet",
      requests: REQ_C,
      cachedRequests: CACHED_C,
      estimatedCostUsd: COST_C,
    },
  ]);
  const gateways = pipe(
    report.byGateway,
    Arr.map((bucket) => bucket.key),
  );
  const models = pipe(
    report.byModel,
    Arr.map((bucket) => bucket.key),
  );

  expect(report.totalRequests).toBe(EXPECTED_TOTAL_REQUESTS);
  expect(report.totalCachedRequests).toBe(EXPECTED_TOTAL_CACHED);
  expect(report.cacheHitRatePercent).toBeCloseTo(EXPECTED_HIT_RATE, PRECISION);
  expect(report.totalEstimatedCostUsd).toBeCloseTo(EXPECTED_TOTAL_COST, PRECISION);
  expect(gateways).toStrictEqual(["gw-batch", "gw-main"]);
  expect(models).toStrictEqual(["claude-sonnet", "gemini-flash"]);
});

test("formats AI Gateway markdown summary with fixed decimal precision", () => {
  const report = summarizeAiGateway([
    {
      gateway: "gw-main",
      model: "claude-sonnet",
      requests: REQ_A,
      cachedRequests: CACHED_A,
      estimatedCostUsd: COST_A,
    },
    {
      gateway: "gw-main",
      model: "gemini-flash",
      requests: REQ_B,
      cachedRequests: CACHED_B,
      estimatedCostUsd: COST_B,
    },
    {
      gateway: "gw-batch",
      model: "claude-sonnet",
      requests: REQ_C,
      cachedRequests: CACHED_C,
      estimatedCostUsd: COST_C,
    },
  ]);
  const markdown = aiGatewayMarkdown(report);

  expect(markdown).toContain("Requests: 200 (cached: 80, hit rate: 40.0%)");
  expect(markdown).toContain("Estimated cost: $3.7500");
});

import { expect, test } from "vite-plus/test";

import { DEFAULT_SAMPLING_RATIO, RAY_SERVER_TIMING, rulesOf, settingsOf } from "./zone-tracing.ts";

/** @hime5 cloudflare-account.zone-tracing.test.zone-id */
const ZONE_ID = "zone";

test("turns tracing on without continuing trace context from callers", () => {
  expect(settingsOf({ zoneId: ZONE_ID, samplingRatio: DEFAULT_SAMPLING_RATIO })).toStrictEqual({
    zoneId: ZONE_ID,
    enabled: true,
    persist: true,
    propagationPolicy: "reject",
    forwardContext: false,
    destinations: [],
    samplingRatio: DEFAULT_SAMPLING_RATIO,
  });
});

test("traces every request that carries the verification header", () => {
  expect(rulesOf(ZONE_ID)).toMatchObject({
    zoneId: ZONE_ID,
    rules: [
      {
        action: "set_trace_settings",
        actionParameters: { samplingRatio: 1 },
        enabled: true,
        expression: 'any(http.request.headers.names[*] == "x-trace-verify")',
      },
    ],
  });
});

test("adds the Ray ID to Server-Timing on every response", () => {
  expect(RAY_SERVER_TIMING).toMatchObject({
    expression: "true",
    action: "rewrite",
    actionParameters: {
      headers: {
        "Server-Timing": { operation: "add", expression: 'concat("cfRay;desc=", cf.ray_id)' },
      },
    },
  });
});

import { Option } from "effect";
import { expect, test } from "vite-plus/test";

import { countWindowDays, resolveBillingWindow } from "./billing.ts";

/** @hime5 work-metrics.billing.test.default-days */
const DEFAULT_DAYS = 14;

/** @hime5 work-metrics.billing.test.expected-billing-days */
const EXPECTED_BILLING_DAYS = 10;

/** @hime5 work-metrics.billing.test.expected-custom-days */
const EXPECTED_CUSTOM_DAYS = 5;

/** @hime5 work-metrics.billing.test.min-days */
const MIN_DAYS = 1;

test("resolves billing_period_start when no custom since/until flags are given", () => {
  const window = resolveBillingWindow({
    nowIsoDate: "2026-12-11",
    days: DEFAULT_DAYS,
    since: Option.none(),
    until: Option.none(),
    billingPeriodStart: Option.some("2026-12-01T00:00:00Z"),
  });

  expect(window).toStrictEqual({
    since: "2026-12-01",
    until: "2026-12-11",
    windowDays: EXPECTED_BILLING_DAYS,
    source: "billing-period",
  });
});

test("falls back to --days when billing_period_start is absent", () => {
  const window = resolveBillingWindow({
    nowIsoDate: "2026-12-15",
    days: DEFAULT_DAYS,
    since: Option.none(),
    until: Option.none(),
    billingPeriodStart: Option.none(),
  });

  expect(window).toStrictEqual({
    since: "2026-12-01",
    until: "2026-12-15",
    windowDays: DEFAULT_DAYS,
    source: "days-fallback",
  });
});

test("prefers explicit --since and --until over billing_period_start", () => {
  const window = resolveBillingWindow({
    nowIsoDate: "2026-12-15",
    days: DEFAULT_DAYS,
    since: Option.some("2026-12-05"),
    until: Option.some("2026-12-10"),
    billingPeriodStart: Option.some("2026-12-01T00:00:00Z"),
  });

  expect(window).toStrictEqual({
    since: "2026-12-05",
    until: "2026-12-10",
    windowDays: EXPECTED_CUSTOM_DAYS,
    source: "custom",
  });
});

test("clamps window days to at least 1 when since equals until", () => {
  expect(countWindowDays("2026-12-11", "2026-12-11")).toBe(MIN_DAYS);
});

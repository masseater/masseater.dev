import { Array as Arr, DateTime, Effect, Option, Schema, String as Str } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import type { CloudflareCredentials } from "./credentials.ts";

/** @hime5 work-metrics.billing.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.billing.iso-date-length */
const ISO_DATE_LENGTH = 10;

/** @hime5 work-metrics.billing.no-cost */
const NO_COST = 0;

/** @hime5 work-metrics.billing.text-start */
const TEXT_START = 0;

/** @hime5 work-metrics.billing.ms-per-day */
const MS_PER_DAY = 86_400_000;

/** @hime5 work-metrics.billing.min-window-days */
const MIN_WINDOW_DAYS = 1;

/** @hime5 work-metrics.billing.window-source */
export const WINDOW_SOURCE = {
  billingPeriod: "billing-period",
  custom: "custom",
  daysFallback: "days-fallback",
} as const;

export type WindowSource = (typeof WINDOW_SOURCE)[keyof typeof WINDOW_SOURCE];

/** @hime5 work-metrics.billing.billing-window */
export type BillingWindow = Readonly<{
  since: string;
  until: string;
  windowDays: number;
  source: WindowSource;
}>;

/** @hime5 work-metrics.billing.resolve-input */
export type ResolveBillingWindowInput = Readonly<{
  nowIsoDate: string;
  days: number;
  since: Option.Option<string>;
  until: Option.Option<string>;
  billingPeriodStart: Option.Option<string>;
}>;

/** @hime5 work-metrics.billing.optional-nullable-string */
const OptionalNullableString = Schema.String.pipe(Schema.NullOr, Schema.optional);

/** @hime5 work-metrics.billing.spend-policy */
const SpendPolicy = Schema.Struct({
  billing_period_start: OptionalNullableString,
});

/** @hime5 work-metrics.billing.spend-policy-list */
const SpendPolicyList = Schema.Array(SpendPolicy);

/** @hime5 work-metrics.billing.spend-policies-response */
const SpendPoliciesResponse = Schema.Struct({
  result: Schema.Union([SpendPolicy, SpendPolicyList]),
});

const toIsoDate = (value: string): string => Str.slice(TEXT_START, ISO_DATE_LENGTH)(value);

const subtractDays = (isoDate: string, days: number): string =>
  Option.match(DateTime.make(isoDate), {
    onNone: () => isoDate,
    onSome: (dt) => dt.pipe(DateTime.subtract({ days }), DateTime.formatIsoDateUtc),
  });

export const countWindowDays = (since: string, until: string): number => {
  const start = Date.parse(toIsoDate(since));
  const end = Date.parse(toIsoDate(until));
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return MIN_WINDOW_DAYS;
  }
  return Math.max(MIN_WINDOW_DAYS, Math.round((end - start) / MS_PER_DAY));
};

const epochMillisOf = (value: string): number =>
  Option.match(DateTime.make(toIsoDate(value)), {
    onNone: () => NO_COST,
    onSome: DateTime.toEpochMillis,
  });

export const usageRangeOf = (
  window: Readonly<{ since: string; until: string }>,
): Readonly<{ fromMs: number; toMs: number }> => ({
  fromMs: epochMillisOf(window.since),
  toMs: epochMillisOf(window.until),
});

const resolveCustomWindow = ({
  today,
  days,
  since,
  until,
}: Readonly<{
  today: string;
  days: number;
  since: Option.Option<string>;
  until: Option.Option<string>;
}>): BillingWindow => {
  const resolvedUntil = Option.match(until, {
    onNone: () => today,
    onSome: toIsoDate,
  });
  const resolvedSince = Option.match(since, {
    onNone: () => subtractDays(resolvedUntil, days),
    onSome: toIsoDate,
  });
  return {
    since: resolvedSince,
    until: resolvedUntil,
    windowDays: countWindowDays(resolvedSince, resolvedUntil),
    source: WINDOW_SOURCE.custom,
  };
};

export const resolveBillingWindow = ({
  nowIsoDate,
  days,
  since,
  until,
  billingPeriodStart,
}: ResolveBillingWindowInput): BillingWindow => {
  const today = toIsoDate(nowIsoDate);
  if (Option.isSome(since) || Option.isSome(until)) {
    return resolveCustomWindow({ today, days, since, until });
  }
  if (Option.isSome(billingPeriodStart) && billingPeriodStart.value.length >= ISO_DATE_LENGTH) {
    const resolvedSince = toIsoDate(billingPeriodStart.value);
    return {
      since: resolvedSince,
      until: today,
      windowDays: countWindowDays(resolvedSince, today),
      source: WINDOW_SOURCE.billingPeriod,
    };
  }
  const fallbackSince = subtractDays(today, days);
  return {
    since: fallbackSince,
    until: today,
    windowDays: countWindowDays(fallbackSince, today),
    source: WINDOW_SOURCE.daysFallback,
  };
};

const isSpendPolicyList = Schema.is(SpendPolicyList);

const toPolicies = (
  result: (typeof SpendPoliciesResponse.Type)["result"],
): readonly (typeof SpendPolicy.Type)[] => {
  if (isSpendPolicyList(result)) {
    return result;
  }
  return [result];
};

const extractBillingPeriodStart = (
  result: (typeof SpendPoliciesResponse.Type)["result"],
): Option.Option<string> =>
  Arr.findFirst(toPolicies(result), (policy) =>
    Option.fromNullishOr(policy.billing_period_start).pipe(
      Option.filter((value) => value.length >= ISO_DATE_LENGTH),
    ),
  );

const fetchBillingPeriodStart = Effect.fn(function* fetchBillingPeriodStart({
  account,
  bearer,
}: CloudflareCredentials) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.get(`${API}/${account}/billing/spend-policies`).pipe(
    HttpClientRequest.bearerToken(bearer),
  );
  const response = yield* client.execute(request);
  const decoded = yield* HttpClientResponse.schemaBodyJson(SpendPoliciesResponse)(response);
  return extractBillingPeriodStart(decoded.result);
});

/** @internal */
export const readBillingPeriodStart = (
  credentials: CloudflareCredentials,
): Effect.Effect<Option.Option<string>, never, HttpClient.HttpClient> =>
  fetchBillingPeriodStart(credentials).pipe(
    Effect.tapError((failure) => Effect.logWarning("billing.unreadable", failure)),
    Effect.orElseSucceed(() => Option.none()),
  );

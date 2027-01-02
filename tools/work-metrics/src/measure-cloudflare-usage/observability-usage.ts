import {
  Array as Arr,
  Effect,
  Number as Num,
  Option,
  Order,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { table } from "#/markdown.ts";
import type { Row } from "#/markdown.ts";

import type { CloudflareCredentials } from "./credentials.ts";

/** @hime5 work-metrics.observability-usage.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.observability-usage.bytes-per-gb */
export const BYTES_PER_GB = 1_000_000_000;

/** @hime5 work-metrics.observability-usage.rolling-retention-days */
export const ROLLING_RETENTION_DAYS = 7;

/** @hime5 work-metrics.observability-usage.paid-free-ingestion-gb */
export const PAID_FREE_INGESTION_GB = 50;

/** @hime5 work-metrics.observability-usage.paid-free-retention-gb-month */
export const PAID_FREE_RETENTION_GB_MONTH = 10;

/** @hime5 work-metrics.observability-usage.percent-scale */
const PERCENT_SCALE = 100;

/** @hime5 work-metrics.observability-usage.no-traffic */
const NO_TRAFFIC = 0;

/** @hime5 work-metrics.observability-usage.no-events */
const NO_EVENTS = 0;

/** @hime5 work-metrics.observability-usage.no-days */
const NO_DAYS = 0;

/** @hime5 work-metrics.observability-usage.gb-digits */
const GB_DIGITS = 3;

/** @hime5 work-metrics.observability-usage.rate-digits */
const RATE_DIGITS = 1;

/** @hime5 work-metrics.observability-usage.unnamed */
const UNNAMED = "(none)";

/** @hime5 work-metrics.observability-usage.entry */
export type ObservabilityUsageEntry = Readonly<{
  dataset: string;
  service: string;
  bytes: number;
  events: number;
}>;

/** @hime5 work-metrics.observability-usage.input */
export type ObservabilityUsageInput = Readonly<{
  entries: readonly ObservabilityUsageEntry[];
  windowDays: number;
}>;

/** @hime5 work-metrics.observability-usage.bucket */
export type ObservabilityBucket = Readonly<{
  name: string;
  bytes: number;
  events: number;
  ingestedGb: number;
  bytesPerEvent: number;
  rollingRetentionGbMonth: number;
}>;

/** @hime5 work-metrics.observability-usage.report */
export type ObservabilityUsageReport = Readonly<{
  windowDays: number;
  totalBytes: number;
  totalEvents: number;
  totalIngestedGb: number;
  totalBytesPerEvent: number;
  totalRollingRetentionGbMonth: number;
  ingestionFreeTierPercent: number;
  retentionFreeTierPercent: number;
  byDataset: readonly ObservabilityBucket[];
  byService: readonly ObservabilityBucket[];
}>;

/** @hime5 work-metrics.observability-usage.breakdown-row */
const BreakdownRow = Schema.Struct({
  dataset: Schema.String,
  service: Schema.String.pipe(Schema.NullOr, Schema.optional),
  count: Schema.Finite,
  eventSize: Schema.Finite,
});

/** @hime5 work-metrics.observability-usage.usage-response */
const UsageResponse = Schema.Struct({
  result: Schema.Struct({ breakdown: Schema.Array(BreakdownRow) }),
});

/** @hime5 work-metrics.observability-usage.usage-range */
export type UsageRange = Readonly<{ fromMs: number; toMs: number }>;

export const toIngestedGb = (bytes: number): number => bytes / BYTES_PER_GB;

export const toBytesPerEvent = (bytes: number, events: number): number => {
  if (events > NO_EVENTS) {
    return bytes / events;
  }
  return NO_TRAFFIC;
};

export const toRollingRetentionGbMonth = (bytes: number, windowDays: number): number => {
  if (windowDays > NO_DAYS) {
    return ((bytes / windowDays) * ROLLING_RETENTION_DAYS) / BYTES_PER_GB;
  }
  return NO_TRAFFIC;
};

const normalizeName = (value: string): string =>
  Option.getOrElse(Option.liftPredicate(value, Str.isNonEmpty), () => UNNAMED);

const byBytesDesc = Order.flip(
  Order.mapInput(Num.Order, (bucket: ObservabilityBucket) => bucket.bytes),
);

const byNameAsc = Order.mapInput(Str.Order, (bucket: ObservabilityBucket) => bucket.name);

export const byBytesThenName: Order.Order<ObservabilityBucket> = Order.combine(
  byBytesDesc,
  byNameAsc,
);

/** @hime5 work-metrics.observability-usage.totals */
type BucketTotals = Readonly<{ bytes: number; events: number }>;

const mergeTotals = (
  existing: Option.Option<BucketTotals>,
  entry: ObservabilityUsageEntry,
): BucketTotals =>
  Option.match(existing, {
    onNone: () => ({ bytes: entry.bytes, events: entry.events }),
    onSome: (prev) => ({
      bytes: prev.bytes + entry.bytes,
      events: prev.events + entry.events,
    }),
  });

const toBucket =
  (windowDays: number) =>
  ([name, { bytes, events }]: readonly [string, BucketTotals]): ObservabilityBucket => ({
    name,
    bytes,
    events,
    ingestedGb: toIngestedGb(bytes),
    bytesPerEvent: toBytesPerEvent(bytes, events),
    rollingRetentionGbMonth: toRollingRetentionGbMonth(bytes, windowDays),
  });

const aggregateBuckets =
  (selectKey: (entry: ObservabilityUsageEntry) => string, windowDays: number) =>
  (entries: readonly ObservabilityUsageEntry[]): readonly ObservabilityBucket[] => {
    const totals = new Map<string, BucketTotals>();
    for (const entry of entries) {
      const key = normalizeName(selectKey(entry));
      const existing = Option.fromNullishOr(totals.get(key));
      totals.set(key, mergeTotals(existing, entry));
    }
    const buckets = pipe([...totals.entries()], Arr.map(toBucket(windowDays)));
    return Arr.sort(buckets, byBytesThenName);
  };

export const summarizeObservabilityUsage = ({
  entries,
  windowDays,
}: ObservabilityUsageInput): ObservabilityUsageReport => {
  const totalBytes = pipe(
    entries,
    Arr.map((entry) => entry.bytes),
    Num.sumAll,
  );
  const totalEvents = pipe(
    entries,
    Arr.map((entry) => entry.events),
    Num.sumAll,
  );
  const totalIngestedGb = toIngestedGb(totalBytes);
  const totalRollingRetentionGbMonth = toRollingRetentionGbMonth(totalBytes, windowDays);
  return {
    windowDays,
    totalBytes,
    totalEvents,
    totalIngestedGb,
    totalBytesPerEvent: toBytesPerEvent(totalBytes, totalEvents),
    totalRollingRetentionGbMonth,
    ingestionFreeTierPercent: (totalIngestedGb / PAID_FREE_INGESTION_GB) * PERCENT_SCALE,
    retentionFreeTierPercent:
      (totalRollingRetentionGbMonth / PAID_FREE_RETENTION_GB_MONTH) * PERCENT_SCALE,
    byDataset: aggregateBuckets((entry) => entry.dataset, windowDays)(entries),
    byService: aggregateBuckets((entry) => entry.service, windowDays)(entries),
  };
};

const bucketRow = (bucket: ObservabilityBucket): Row => ({
  name: bucket.name,
  ingestedGb: bucket.ingestedGb.toFixed(GB_DIGITS),
  events: bucket.events,
  bytesPerEvent: bucket.bytesPerEvent.toFixed(RATE_DIGITS),
  retentionGbMonth: bucket.rollingRetentionGbMonth.toFixed(GB_DIGITS),
});

/** @hime5 work-metrics.observability-usage.bucket-columns */
const BUCKET_COLUMNS: readonly string[] = [
  "name",
  "ingestedGb",
  "events",
  "bytesPerEvent",
  "retentionGbMonth",
];

export const observabilityUsageMarkdown = (report: ObservabilityUsageReport): string => {
  const datasetRows = pipe(report.byDataset, Arr.map(bucketRow));
  const serviceRows = pipe(report.byService, Arr.map(bucketRow));
  const summaryLines = [
    "### Workers Observability usage",
    "",
    `- Window: ${String(report.windowDays)} days`,
    `- Ingested: ${report.totalIngestedGb.toFixed(GB_DIGITS)} GB (${report.ingestionFreeTierPercent.toFixed(RATE_DIGITS)}% of ${String(PAID_FREE_INGESTION_GB)} GB paid free tier)`,
    `- 7-day rolling retention: ${report.totalRollingRetentionGbMonth.toFixed(GB_DIGITS)} GB-month (${report.retentionFreeTierPercent.toFixed(RATE_DIGITS)}% of ${String(PAID_FREE_RETENTION_GB_MONTH)} GB-month paid free tier)`,
    `- Events: ${String(report.totalEvents)} (${report.totalBytesPerEvent.toFixed(RATE_DIGITS)} bytes/event)`,
    "",
    "#### By dataset",
    "",
    table(BUCKET_COLUMNS)(datasetRows),
    "",
    "#### By service",
    "",
    table(BUCKET_COLUMNS)(serviceRows),
  ];
  return Arr.join(summaryLines, "\n");
};

const toEntry = (row: typeof BreakdownRow.Type): ObservabilityUsageEntry => ({
  dataset: row.dataset,
  service: row.service ?? UNNAMED,
  bytes: row.eventSize,
  events: row.count,
});

/** @internal */
export const readObservabilityUsage = Effect.fn(function* readObservabilityUsage({
  account,
  bearer,
  fromMs,
  toMs,
}: CloudflareCredentials & UsageRange) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.get(`${API}/${account}/workers/observability/usage`).pipe(
    HttpClientRequest.setUrlParams({ from: String(fromMs), to: String(toMs) }),
    HttpClientRequest.bearerToken(bearer),
  );
  const response = yield* client.execute(request);
  const decoded = yield* HttpClientResponse.schemaBodyJson(UsageResponse)(response);
  return pipe(decoded.result.breakdown, Arr.map(toEntry));
});

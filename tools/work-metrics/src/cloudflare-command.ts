import { Array as Arr, Config, DateTime, Effect, Option, Schema, pipe } from "effect";
import { Command, Flag } from "effect/cli";

import {
  aiGatewayMarkdown,
  analyzeWorkerInventory,
  meterGroups,
  observabilityUsageMarkdown,
  readAiGatewayRows,
  readBillingPeriodStart,
  readCloudflareCredentials,
  readObservabilityUsage,
  readWorkerInventory,
  resolveBillingWindow,
  usageRangeOf,
  summarizeAiGateway,
  summarizeObservabilityUsage,
  usageOf,
  usageSummary,
  workerInventoryMarkdown,
} from "#/measure-cloudflare-usage/index.ts";
import { writeReport } from "#/output.ts";

import { daysFlag, outFlag } from "./flags.ts";

/** @hime5 work-metrics.cloudflare-command.since-flag */
const sinceFlag = Flag.optional(Flag.String("since"));

/** @hime5 work-metrics.cloudflare-command.until-config */
const untilConfig = Config.option(Config.String("CLOUDFLARE_USAGE_UNTIL"));

/** @hime5 work-metrics.cloudflare-command.share */
const Share = Schema.Struct({
  resource: Schema.String,
  amount: Schema.Finite,
  percent: Schema.Finite,
});

/** @hime5 work-metrics.cloudflare-command.usage */
const Usage = Schema.Struct({
  meter: Schema.String,
  total: Schema.Finite,
  resources: Schema.Array(Share),
});

/** @hime5 work-metrics.cloudflare-command.window-schema */
const WindowSchema = Schema.Struct({
  since: Schema.String,
  until: Schema.String,
  windowDays: Schema.Finite,
  source: Schema.Literals(["billing-period", "custom", "days-fallback"]),
});

/** @hime5 work-metrics.cloudflare-command.observability-bucket */
const ObservabilityBucketSchema = Schema.Struct({
  name: Schema.String,
  bytes: Schema.Finite,
  events: Schema.Finite,
  ingestedGb: Schema.Finite,
  bytesPerEvent: Schema.Finite,
  rollingRetentionGbMonth: Schema.Finite,
});

/** @hime5 work-metrics.cloudflare-command.observability-report */
const ObservabilityReportSchema = Schema.Struct({
  windowDays: Schema.Finite,
  totalBytes: Schema.Finite,
  totalEvents: Schema.Finite,
  totalIngestedGb: Schema.Finite,
  totalBytesPerEvent: Schema.Finite,
  totalRollingRetentionGbMonth: Schema.Finite,
  ingestionFreeTierPercent: Schema.Finite,
  retentionFreeTierPercent: Schema.Finite,
  byDataset: Schema.Array(ObservabilityBucketSchema),
  byService: Schema.Array(ObservabilityBucketSchema),
});

/** @hime5 work-metrics.cloudflare-command.ai-gateway-bucket */
const AiGatewayBucketSchema = Schema.Struct({
  key: Schema.String,
  requests: Schema.Finite,
  cachedRequests: Schema.Finite,
  cacheHitRatePercent: Schema.Finite,
  estimatedCostUsd: Schema.Finite,
});

/** @hime5 work-metrics.cloudflare-command.ai-gateway-model-bucket */
const AiGatewayModelBucketSchema = Schema.Struct({
  gateway: Schema.String,
  model: Schema.String,
  requests: Schema.Finite,
  cachedRequests: Schema.Finite,
  cacheHitRatePercent: Schema.Finite,
  estimatedCostUsd: Schema.Finite,
});

/** @hime5 work-metrics.cloudflare-command.ai-gateway-report */
const AiGatewayReportSchema = Schema.Struct({
  totalRequests: Schema.Finite,
  totalCachedRequests: Schema.Finite,
  cacheHitRatePercent: Schema.Finite,
  totalEstimatedCostUsd: Schema.Finite,
  byGateway: Schema.Array(AiGatewayBucketSchema),
  byModel: Schema.Array(AiGatewayBucketSchema),
  byGatewayModel: Schema.Array(AiGatewayModelBucketSchema),
});

/** @hime5 work-metrics.cloudflare-command.worker-inventory-item */
const WorkerInventoryItemSchema = Schema.Struct({
  scriptName: Schema.String,
  logsEnabled: Schema.Boolean,
  invocationLogs: Schema.Boolean,
  logsSampleRate: Schema.OptionFromNullOr(Schema.Finite),
  tracesEnabled: Schema.Boolean,
  tracesSampleRate: Schema.OptionFromNullOr(Schema.Finite),
  issuesEnabled: Schema.Boolean,
});

/** @hime5 work-metrics.cloudflare-command.worker-inventory-report */
const WorkerInventoryReportSchema = Schema.Struct({
  workers: Schema.Array(WorkerInventoryItemSchema),
  unsampledWorkers: Schema.Array(WorkerInventoryItemSchema),
});

/** @hime5 work-metrics.cloudflare-command.cloudflare-report */
const CloudflareReport = Schema.Struct({
  window: WindowSchema,
  meters: Schema.Array(Usage),
  observability: ObservabilityReportSchema,
  aiGateway: AiGatewayReportSchema,
  workerInventory: WorkerInventoryReportSchema,
});

const resolvePeriodStart = Effect.fn("command.cloudflare.periodStart")(
  function* resolvePeriodStart({
    since,
    until,
    credentials,
  }: Readonly<{
    since: Option.Option<string>;
    until: Option.Option<string>;
    credentials: Effect.Success<ReturnType<typeof readCloudflareCredentials>>;
  }>) {
    if (Option.isSome(since) || Option.isSome(until)) {
      return Option.none<string>();
    }
    return yield* readBillingPeriodStart(credentials);
  },
);

const collectCloudflareReport = Effect.fn("command.cloudflare.collect")(
  function* collectCloudflareReport({
    credentials,
    window,
  }: Readonly<{
    credentials: Effect.Success<ReturnType<typeof readCloudflareCredentials>>;
    window: ReturnType<typeof resolveBillingWindow>;
  }>) {
    const range = { since: window.since, until: window.until };
    const meters = yield* meterGroups(range);
    const usages = pipe(
      meters,
      Arr.map(({ meter, groups }) => usageOf(meter)(groups)),
    );
    const observabilityEntries = yield* readObservabilityUsage({
      ...credentials,
      ...usageRangeOf(window),
    });
    const observability = summarizeObservabilityUsage({
      entries: observabilityEntries,
      windowDays: window.windowDays,
    });
    const gatewayRows = yield* readAiGatewayRows({ ...credentials, ...range });
    const workerRecords = yield* readWorkerInventory(credentials);
    return {
      window,
      meters: usages,
      observability,
      aiGateway: summarizeAiGateway(gatewayRows),
      workerInventory: analyzeWorkerInventory(workerRecords),
    };
  },
);

const runCloudflare = Effect.fn("command.cloudflare")(function* runCloudflare({
  days,
  since,
  out,
}: Readonly<{
  days: number;
  since: Option.Option<string>;
  out: string;
}>) {
  const now = yield* DateTime.now;
  const nowIsoDate = DateTime.formatIsoDateUtc(now);
  const until = yield* untilConfig;
  const credentials = yield* readCloudflareCredentials();
  const billingPeriodStart = yield* resolvePeriodStart({ since, until, credentials });
  const window = resolveBillingWindow({ nowIsoDate, days, since, until, billingPeriodStart });
  const report = yield* collectCloudflareReport({ credentials, window });
  const summary = Arr.join(
    [
      `## Cloudflare usage per resource, ${window.since} to ${window.until} (${window.source})`,
      usageSummary(report.meters),
      observabilityUsageMarkdown(report.observability),
      aiGatewayMarkdown(report.aiGateway),
      workerInventoryMarkdown(report.workerInventory),
    ],
    "\n\n",
  );
  yield* writeReport({
    out,
    name: "cloudflare",
    codec: CloudflareReport,
    value: report,
    summary: `${summary}\n`,
  });
});

/**
 * @hime5 work-metrics.cloudflare-command.cloudflare-command
 * @internal
 */
export const cloudflareCommand = Command.make(
  "cloudflare",
  { days: daysFlag, since: sinceFlag, out: outFlag },
  runCloudflare,
);

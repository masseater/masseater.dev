import { Array as Arr, Effect, Option, Order, Schema, String as Str, pipe } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { table } from "#/markdown.ts";
import type { Row } from "#/markdown.ts";

import type { CloudflareCredentials } from "./credentials.ts";

/** @hime5 work-metrics.worker-inventory.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.worker-inventory.full-sample-rate */
const FULL_SAMPLE_RATE = 1;

/** @hime5 work-metrics.worker-inventory.concurrency */
const CONCURRENCY = 8;

/** @hime5 work-metrics.worker-inventory.unset-label */
const UNSET_LABEL = "(unset)";

/** @hime5 work-metrics.worker-inventory.opt-bool */
const OptionalNullableBoolean = Schema.Boolean.pipe(Schema.NullOr, Schema.optional);

/** @hime5 work-metrics.worker-inventory.opt-finite */
const OptionalNullableFinite = Schema.Finite.pipe(Schema.NullOr, Schema.optional);

/** @hime5 work-metrics.worker-inventory.logs-schema */
const LogsSchema = Schema.Struct({
  enabled: OptionalNullableBoolean,
  invocation_logs: OptionalNullableBoolean,
  head_sampling_rate: OptionalNullableFinite,
  persist: OptionalNullableBoolean,
});

/** @hime5 work-metrics.worker-inventory.traces-schema */
const TracesSchema = Schema.Struct({
  enabled: OptionalNullableBoolean,
  head_sampling_rate: OptionalNullableFinite,
  persist: OptionalNullableBoolean,
});

/** @hime5 work-metrics.worker-inventory.issues-schema */
const IssuesSchema = Schema.Struct({
  enabled: OptionalNullableBoolean,
});

/** @hime5 work-metrics.worker-inventory.observability-schema */
const ObservabilitySchema = Schema.Struct({
  enabled: OptionalNullableBoolean,
  head_sampling_rate: OptionalNullableFinite,
  logs: LogsSchema.pipe(Schema.NullOr, Schema.optional),
  traces: TracesSchema.pipe(Schema.NullOr, Schema.optional),
  issues: IssuesSchema.pipe(Schema.NullOr, Schema.optional),
});

export type WorkerObservabilityLogsRaw = typeof LogsSchema.Type;

export type WorkerObservabilityTracesRaw = typeof TracesSchema.Type;

export type WorkerObservabilityRaw = typeof ObservabilitySchema.Type;

/** @hime5 work-metrics.worker-inventory.settings-record */
export type WorkerSettingsRecord = Readonly<{
  scriptName: string;
  observability: Option.Option<WorkerObservabilityRaw>;
}>;

/** @hime5 work-metrics.worker-inventory.item */
export type WorkerInventoryItem = Readonly<{
  scriptName: string;
  logsEnabled: boolean;
  invocationLogs: boolean;
  logsSampleRate: Option.Option<number>;
  tracesEnabled: boolean;
  tracesSampleRate: Option.Option<number>;
  issuesEnabled: boolean;
}>;

/** @hime5 work-metrics.worker-inventory.report */
export type WorkerInventoryReport = Readonly<{
  workers: readonly WorkerInventoryItem[];
  unsampledWorkers: readonly WorkerInventoryItem[];
}>;

/** @hime5 work-metrics.worker-inventory.scripts-response */
const ScriptsResponse = Schema.Struct({
  result: Schema.Array(Schema.Struct({ id: Schema.String })),
});

/** @hime5 work-metrics.worker-inventory.settings-response */
const SettingsResponse = Schema.Struct({
  result: Schema.Struct({
    observability: ObservabilitySchema.pipe(Schema.NullOr, Schema.optional),
  }),
});

const byScriptName: Order.Order<WorkerInventoryItem> = Order.mapInput(
  Str.Order,
  (item: WorkerInventoryItem) => item.scriptName,
);

const extractLogsSettings = (
  logs: Option.Option<WorkerObservabilityLogsRaw>,
  rootEnabled: boolean,
  rootRate: Option.Option<number>,
): Readonly<{
  logsEnabled: boolean;
  invocationLogs: boolean;
  logsSampleRate: Option.Option<number>;
}> => {
  const logsEnabled = pipe(
    logs,
    Option.flatMap((entry) => Option.fromNullishOr(entry.enabled)),
    Option.getOrElse(() => rootEnabled),
  );
  const invocationLogs = pipe(
    logs,
    Option.flatMap((entry) => Option.fromNullishOr(entry.invocation_logs)),
    Option.getOrElse(() => logsEnabled),
  );
  const logsSampleRate = pipe(
    logs,
    Option.flatMap((entry) => Option.fromNullishOr(entry.head_sampling_rate)),
    Option.orElse(() => rootRate),
  );
  return { logsEnabled, invocationLogs, logsSampleRate };
};

const extractTracesSettings = (
  traces: Option.Option<WorkerObservabilityTracesRaw>,
  rootRate: Option.Option<number>,
): Readonly<{ tracesEnabled: boolean; tracesSampleRate: Option.Option<number> }> => {
  const tracesEnabled = pipe(
    traces,
    Option.flatMap((entry) => Option.fromNullishOr(entry.enabled)),
    Option.getOrElse(() => false),
  );
  const tracesSampleRate = pipe(
    traces,
    Option.flatMap((entry) => Option.fromNullishOr(entry.head_sampling_rate)),
    Option.orElse(() => rootRate),
  );
  return { tracesEnabled, tracesSampleRate };
};

const toInventoryItem = ({
  scriptName,
  observability,
}: WorkerSettingsRecord): WorkerInventoryItem => {
  const rootEnabled = Option.match(observability, {
    onNone: () => false,
    onSome: (obs) => obs.enabled === true,
  });
  const rootRate = pipe(
    observability,
    Option.flatMap((obs) => Option.fromNullishOr(obs.head_sampling_rate)),
  );
  const logs = pipe(
    observability,
    Option.flatMap((obs) => Option.fromNullishOr(obs.logs)),
  );
  const traces = pipe(
    observability,
    Option.flatMap((obs) => Option.fromNullishOr(obs.traces)),
  );
  const issues = pipe(
    observability,
    Option.flatMap((obs) => Option.fromNullishOr(obs.issues)),
  );
  const issuesEnabled = pipe(
    issues,
    Option.flatMap((entry) => Option.fromNullishOr(entry.enabled)),
    Option.getOrElse(() => false),
  );
  return {
    scriptName,
    ...extractLogsSettings(logs, rootEnabled, rootRate),
    ...extractTracesSettings(traces, rootRate),
    issuesEnabled,
  };
};

const isUnsampledRate = (rate: Option.Option<number>): boolean =>
  Option.match(rate, {
    onNone: () => true,
    onSome: (value) => value >= FULL_SAMPLE_RATE,
  });

export const isUnsampledWorker = (item: WorkerInventoryItem): boolean =>
  (item.logsEnabled && isUnsampledRate(item.logsSampleRate)) ||
  (item.tracesEnabled && isUnsampledRate(item.tracesSampleRate));

export const analyzeWorkerInventory = (
  records: readonly WorkerSettingsRecord[],
): WorkerInventoryReport => {
  const workers = Arr.sort(pipe(records, Arr.map(toInventoryItem)), byScriptName);
  const unsampledWorkers = pipe(workers, Arr.filter(isUnsampledWorker));
  return { workers, unsampledWorkers };
};

const formatRate = (rate: Option.Option<number>): string =>
  Option.match(rate, {
    onNone: () => UNSET_LABEL,
    onSome: String,
  });

const inventoryRow = (item: WorkerInventoryItem): Row => ({
  scriptName: item.scriptName,
  logsEnabled: String(item.logsEnabled),
  invocationLogs: String(item.invocationLogs),
  logsSampleRate: formatRate(item.logsSampleRate),
  tracesEnabled: String(item.tracesEnabled),
  tracesSampleRate: formatRate(item.tracesSampleRate),
  issuesEnabled: String(item.issuesEnabled),
});

/** @hime5 work-metrics.worker-inventory.columns */
const COLUMNS: readonly string[] = [
  "scriptName",
  "logsEnabled",
  "invocationLogs",
  "logsSampleRate",
  "tracesEnabled",
  "tracesSampleRate",
  "issuesEnabled",
];

export const workerInventoryMarkdown = (report: WorkerInventoryReport): string => {
  const rows = pipe(report.workers, Arr.map(inventoryRow));
  return Arr.join(
    [
      "### Deployed Workers Observability inventory",
      "",
      `- Total Workers: ${String(report.workers.length)}`,
      `- Unsampled Workers (enabled logs/traces with sample rate unset or >= 1): ${String(report.unsampledWorkers.length)}`,
      "",
      table(COLUMNS)(rows),
    ],
    "\n",
  );
};

const fetchWorkerSettings = Effect.fn("cloudflareUsage.workerSettings")(
  function* fetchWorkerSettings({
    account,
    bearer,
    scriptName,
  }: CloudflareCredentials & Readonly<{ scriptName: string }>) {
    const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
    const request = HttpClientRequest.get(
      `${API}/${account}/workers/scripts/${encodeURIComponent(scriptName)}/settings`,
    ).pipe(HttpClientRequest.bearerToken(bearer));
    const response = yield* client.execute(request);
    const decoded = yield* HttpClientResponse.schemaBodyJson(SettingsResponse)(response);
    return {
      scriptName,
      observability: Option.fromNullishOr(decoded.result.observability),
    } satisfies WorkerSettingsRecord;
  },
);

const fetchAllWorkerSettings = Effect.fn("cloudflareUsage.workerInventory")(
  function* fetchAllWorkerSettings(credentials: CloudflareCredentials) {
    const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
    const listRequest = HttpClientRequest.get(`${API}/${credentials.account}/workers/scripts`).pipe(
      HttpClientRequest.bearerToken(credentials.bearer),
    );
    const listResponse = yield* client.execute(listRequest);
    const listed = yield* HttpClientResponse.schemaBodyJson(ScriptsResponse)(listResponse);
    return yield* Effect.forEach(
      listed.result,
      ({ id }) =>
        fetchWorkerSettings({ ...credentials, scriptName: id }).pipe(
          Effect.orElseSucceed((): WorkerSettingsRecord => ({
            scriptName: id,
            observability: Option.none(),
          })),
        ),
      { concurrency: CONCURRENCY },
    );
  },
);

/** @internal */
export const readWorkerInventory = (
  credentials: CloudflareCredentials,
): Effect.Effect<readonly WorkerSettingsRecord[], never, HttpClient.HttpClient> =>
  fetchAllWorkerSettings(credentials).pipe(Effect.orElseSucceed(() => []));

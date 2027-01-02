import { fromApiToken } from "@distilled.cloud/cloudflare/Credentials";
import {
  getObservabilityTracingSettings,
  listZones,
  updateObservabilityTracingSettings,
} from "@distilled.cloud/cloudflare/zones";
import {
  deleteDemotion,
  readDemotions,
  writeDemotion,
} from "@r_masseater/cloudflare-site/demotions";
import {
  Array as Arr,
  Config,
  Console,
  DateTime,
  Effect,
  FileSystem,
  Layer,
  Option,
  Path,
  Schema,
  pipe,
} from "effect";
import { Command, Flag } from "effect/cli";
import { HttpClient, HttpClientRequest } from "effect/http";

import {
  DEFAULT_DAILY_LIMIT_GB,
  DEFAULT_DEMOTED_SAMPLE_RATE,
  DEFAULT_WEBSITE_DAILY_LIMIT_GB,
  DEFAULT_ZONE_DAILY_LIMIT_GB,
  DEMOTED_ZONE_SAMPLING_RATIO,
  ZONE_SAMPLING_RATIO,
  analyzeWorkerInventory,
  buildSettingsPatch,
  cloudflareToken,
  deduplicateDemotionNotifications,
  formatDemotionNotification,
  isWebsite,
  isZoneTraces,
  planDemotions,
  planZoneTracing,
  readCloudflareCredentials,
  readObservabilityUsage,
  readWorkerInventory,
  recordOf,
  summarizeObservabilityUsage,
  zoneDemotionKeyOf,
} from "#/measure-cloudflare-usage/index.ts";
import type {
  CloudflareCredentials,
  DemotionPlan,
  DemotionRecord,
  ObservabilityUsageEntry,
  PlannedDemotion,
  InventoriedWorker,
  WorkerObservabilityRaw,
  WorkerSettingsPatch,
  WorkerSettingsRecord,
  ZoneTracingPlan,
} from "#/measure-cloudflare-usage/index.ts";

/** @hime5 work-metrics.cloudflare-governor-command.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.cloudflare-governor-command.one-day */
const ONE_DAY = 1;

/** @hime5 work-metrics.cloudflare-governor-command.no-demotions */
const NO_DEMOTIONS = 0;

/** @hime5 work-metrics.cloudflare-governor-command.bytes-per-gb */
const BYTES_PER_GB = 1_000_000_000;

/** @hime5 work-metrics.cloudflare-governor-command.gb-digits */
const GB_DIGITS = 3;

/** @hime5 work-metrics.cloudflare-governor-command.dry-run-flag */
const dryRunFlag = Flag.Boolean("dry-run").pipe(Flag.withDefault(false));

/** @hime5 work-metrics.cloudflare-governor-command.daily-limit-gb-config */
const dailyLimitGbConfig = Config.Number("CLOUDFLARE_DAILY_INGESTION_LIMIT_GB").pipe(
  Config.withDefault(DEFAULT_DAILY_LIMIT_GB),
);

/** @hime5 work-metrics.cloudflare-governor-command.website-limit-gb-config */
const websiteLimitGbConfig = Config.Number("CLOUDFLARE_WEBSITE_DAILY_INGESTION_LIMIT_GB").pipe(
  Config.withDefault(DEFAULT_WEBSITE_DAILY_LIMIT_GB),
);

/** @hime5 work-metrics.cloudflare-governor-command.zone-limit-gb-config */
const zoneLimitGbConfig = Config.Number("CLOUDFLARE_ZONE_TRACING_DAILY_INGESTION_LIMIT_GB").pipe(
  Config.withDefault(DEFAULT_ZONE_DAILY_LIMIT_GB),
);

/** @hime5 work-metrics.cloudflare-governor-command.traced-zone-config */
const tracedZoneConfig = Config.String("CLOUDFLARE_TRACED_ZONE").pipe(
  Config.withDefault("masseater.dev"),
);

/** @hime5 work-metrics.cloudflare-governor-command.day-ms */
const DAY_MS = 86_400_000;

/** @hime5 work-metrics.cloudflare-governor-command.target-rate-config */
const targetRateConfig = Config.Number("CLOUDFLARE_DEMOTION_SAMPLE_RATE").pipe(
  Config.withDefault(DEFAULT_DEMOTED_SAMPLE_RATE),
);

/** @hime5 work-metrics.cloudflare-governor-command.state-file-config */
const stateFileConfig = Config.option(Config.String("CLOUDFLARE_GOVERNOR_STATE_FILE"));

/** @hime5 work-metrics.cloudflare-governor-command.state-schema */
const GovernorStateSchema = Schema.fromJsonString(
  Schema.Struct({
    sentKeys: Schema.Array(Schema.String),
  }),
);

/** @hime5 work-metrics.cloudflare-governor-command.empty-keys */
const EMPTY_KEYS: readonly string[] = [];

const readSentKeys = Effect.fn(function* readSentKeys(stateFile: Option.Option<string>) {
  if (Option.isNone(stateFile)) {
    return EMPTY_KEYS;
  }
  const fs = yield* FileSystem.FileSystem;
  const exists = yield* fs.exists(stateFile.value);
  if (!exists) {
    return EMPTY_KEYS;
  }
  const raw = yield* fs.readFileString(stateFile.value);
  const decoded = yield* Schema.decodeEffect(GovernorStateSchema)(raw).pipe(
    Effect.orElseSucceed(() => ({ sentKeys: EMPTY_KEYS })),
  );
  return decoded.sentKeys;
});

const writeSentKeys = Effect.fn(function* writeSentKeys(
  stateFile: Option.Option<string>,
  sentKeys: readonly string[],
) {
  if (Option.isNone(stateFile)) {
    return;
  }
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const encoded = yield* Schema.encodeEffect(GovernorStateSchema)({ sentKeys });
  yield* fs.makeDirectory(path.dirname(stateFile.value), { recursive: true });
  yield* fs.writeFileString(stateFile.value, encoded);
});

const putWorkerSettings = Effect.fn(function* putWorkerSettings({
  account,
  bearer,
  scriptName,
  patch,
}: CloudflareCredentials & Readonly<{ scriptName: string; patch: WorkerSettingsPatch }>) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = HttpClientRequest.put(
    `${API}/${account}/workers/scripts/${encodeURIComponent(scriptName)}/settings`,
  ).pipe(HttpClientRequest.bearerToken(bearer), HttpClientRequest.bodyJsonUnsafe(patch));
  yield* client.execute(request);
});

const applyDemotions = Effect.fn(function* applyDemotions({
  credentials,
  demotions,
  records,
}: Readonly<{
  credentials: CloudflareCredentials;
  demotions: readonly PlannedDemotion[];
  records: readonly WorkerSettingsRecord[];
}>) {
  const rawEntries: readonly (readonly [string, Option.Option<WorkerObservabilityRaw>])[] = pipe(
    records,
    Arr.map((record): readonly [string, Option.Option<WorkerObservabilityRaw>] => [
      record.scriptName,
      record.observability,
    ]),
  );
  const rawByScript = new Map(rawEntries);
  for (const demotion of demotions) {
    const current = Option.flatten(Option.fromNullishOr(rawByScript.get(demotion.scriptName)));
    const patch = buildSettingsPatch(current, demotion.afterRate);
    yield* putWorkerSettings({ ...credentials, scriptName: demotion.scriptName, patch });
  }
});

const emitNotifications = Effect.fn(function* emitNotifications({
  dryRun,
  dayUtc,
  planned,
  stateFile,
}: Readonly<{
  dryRun: boolean;
  dayUtc: string;
  planned: readonly PlannedDemotion[];
  stateFile: Option.Option<string>;
}>) {
  const sentKeys = yield* readSentKeys(stateFile);
  const { toNotify, nextSentKeys } = deduplicateDemotionNotifications({
    planned,
    sentKeys,
    dayUtc,
  });
  if (toNotify.length === NO_DEMOTIONS) {
    return;
  }
  const body = formatDemotionNotification(toNotify);
  if (dryRun) {
    yield* Console.log(`[dry-run] ${body}`);
    return;
  }
  yield* Console.log(body);
  yield* writeSentKeys(stateFile, nextSentKeys);
});

const loadGovernorInputs = Effect.fn(function* loadGovernorInputs(
  credentials: CloudflareCredentials,
) {
  const now = yield* DateTime.now;
  const dayUtc = DateTime.formatIsoDateUtc(now);
  const toMs = DateTime.toEpochMillis(now);
  const entries = yield* readObservabilityUsage({ ...credentials, fromMs: toMs - DAY_MS, toMs });
  const records = yield* readWorkerInventory(credentials);
  const demotions = yield* readDemotions(credentials.account);
  return { dayUtc, entries, records, demotions: new Map(demotions) };
});

/** @hime5 work-metrics.cloudflare-governor-command.tier */
type Tier = Readonly<{ name: string; website: boolean; dailyLimitGb: number }>;

const tierPlan = ({
  tier,
  entries,
  workers,
  demotions,
  targetRate,
  zoneKeys,
}: Readonly<{
  tier: Tier;
  entries: readonly ObservabilityUsageEntry[];
  workers: readonly InventoriedWorker[];
  demotions: ReadonlyMap<string, DemotionRecord>;
  targetRate: number;
  zoneKeys: readonly string[];
}>): DemotionPlan => {
  const websites = new Set(
    pipe(
      workers,
      Arr.filter(isWebsite),
      Arr.map(({ scriptName }) => scriptName),
    ),
  );
  const inTier = (name: string): boolean => websites.has(name) === tier.website;
  const isWorkerRecord = ([name]: readonly [string, DemotionRecord]): boolean =>
    inTier(name) && !Arr.contains(zoneKeys, name);
  const members = pipe(
    workers,
    Arr.filter(({ scriptName }) => inTier(scriptName)),
  );
  const tierEntries = pipe(
    entries,
    Arr.filter((entry) => inTier(entry.service) && !isZoneTraces(entry)),
  );
  const tierRecords = pipe([...demotions], Arr.filter(isWorkerRecord));
  return planDemotions({
    usage24h: summarizeObservabilityUsage({ entries: tierEntries, windowDays: ONE_DAY }),
    workers: members,
    records: new Map(tierRecords),
    dailyLimitGb: tier.dailyLimitGb,
    targetSampleRate: targetRate,
  });
};

const applyPlan = Effect.fn(function* applyPlan({
  credentials,
  plan,
  records,
}: Readonly<{
  credentials: CloudflareCredentials;
  plan: DemotionPlan;
  records: readonly WorkerSettingsRecord[];
}>) {
  yield* applyDemotions({ credentials, demotions: plan.demotions, records });
  yield* Effect.forEach(
    plan.demotions,
    (demotion) => writeDemotion(credentials.account, demotion.scriptName, recordOf(demotion)),
    { concurrency: 1, discard: true },
  );
  yield* Effect.forEach(
    plan.cleared,
    (scriptName) => deleteDemotion(credentials.account, scriptName),
    { concurrency: 1, discard: true },
  );
});

const tiersOf = (dailyLimitGb: number, websiteLimitGb: number): readonly Tier[] => [
  { name: "workers", website: false, dailyLimitGb },
  { name: "plover websites", website: true, dailyLimitGb: websiteLimitGb },
];

const reportPlan = (tier: Tier, plan: DemotionPlan): Effect.Effect<void> => {
  const cleared = Arr.join(plan.cleared, ",");
  return Console.log(
    `${tier.name}: 24h ${plan.totalGb24h.toFixed(GB_DIGITS)} GB, limit ${plan.dailyLimitGb.toFixed(GB_DIGITS)} GB, demoted ${String(plan.demotions.length)}, cleared ${cleared}`,
  );
};

const setZoneRatio = Effect.fn(function* setZoneRatio(zoneName: string, samplingRatio: number) {
  const zones = yield* listZones({ name: zoneName });
  const zone = yield* Effect.fromOption(Arr.head(zones.result));
  const current = yield* getObservabilityTracingSettings({ zoneId: zone.id });
  yield* updateObservabilityTracingSettings({ ...current, zoneId: zone.id, samplingRatio });
});

const applyZonePlan = Effect.fn(function* applyZonePlan({
  account,
  zoneName,
  action,
}: Readonly<{ account: string; zoneName: string; action: ZoneTracingPlan["action"] }>) {
  const key = zoneDemotionKeyOf(zoneName);
  if (action.kind === "demote") {
    yield* setZoneRatio(zoneName, DEMOTED_ZONE_SAMPLING_RATIO);
    yield* writeDemotion(account, key, action.record);
  }
  if (action.kind === "restore") {
    yield* setZoneRatio(zoneName, ZONE_SAMPLING_RATIO);
    yield* deleteDemotion(account, key);
  }
});

const governZoneTracing = Effect.fn(function* governZoneTracing({
  credentials,
  entries,
  demotions,
  dryRun,
}: Readonly<{
  credentials: CloudflareCredentials;
  entries: readonly ObservabilityUsageEntry[];
  demotions: ReadonlyMap<string, DemotionRecord>;
  dryRun: boolean;
}>) {
  const { zoneName, dailyLimitGb } = yield* Effect.all(
    { zoneName: tracedZoneConfig, dailyLimitGb: zoneLimitGbConfig },
    { concurrency: 1 },
  );
  const record = Option.fromNullishOr(demotions.get(zoneDemotionKeyOf(zoneName)));
  const { bytes24h, action } = planZoneTracing({ entries, record, dailyLimitGb });
  yield* Console.log(
    `zone tracing ${zoneName}: 24h ${(bytes24h / BYTES_PER_GB).toFixed(GB_DIGITS)} GB, limit ${dailyLimitGb.toFixed(GB_DIGITS)} GB, ${action.kind}`,
  );
  if (!dryRun) {
    yield* applyZonePlan({ account: credentials.account, zoneName, action });
  }
  return zoneDemotionKeyOf(zoneName);
});

const runGovernor = Effect.fn(function* runGovernor({
  dryRun,
}: Readonly<{
  dryRun: boolean;
}>) {
  const { dailyLimitGb, websiteLimitGb, targetRate, stateFile } = yield* Effect.all(
    {
      dailyLimitGb: dailyLimitGbConfig,
      websiteLimitGb: websiteLimitGbConfig,
      targetRate: targetRateConfig,
      stateFile: stateFileConfig,
    },
    { concurrency: 1 },
  );
  const credentials = yield* readCloudflareCredentials();
  const { dayUtc, entries, records, demotions } = yield* loadGovernorInputs(credentials);
  const zoneKey = yield* governZoneTracing({ credentials, entries, demotions, dryRun });
  const { workers } = analyzeWorkerInventory(records);
  const plans = pipe(
    tiersOf(dailyLimitGb, websiteLimitGb),
    Arr.map((tier) => {
      const plan = tierPlan({ tier, entries, workers, demotions, targetRate, zoneKeys: [zoneKey] });
      return [tier, plan] as const;
    }),
  );
  yield* Effect.forEach(plans, ([tier, plan]) => reportPlan(tier, plan), {
    concurrency: 1,
    discard: true,
  });
  if (!dryRun) {
    yield* Effect.forEach(plans, ([, plan]) => applyPlan({ credentials, plan, records }), {
      concurrency: 1,
      discard: true,
    });
  }
  yield* emitNotifications({
    dryRun,
    dayUtc,
    planned: pipe(
      plans,
      Arr.flatMap(([, plan]) => plan.demotions),
    ),
    stateFile,
  });
});
/**
 * @hime5 work-metrics.cloudflare-governor-command.cloudflare
 * @internal
 */
export const cloudflare = Layer.unwrap(
  cloudflareToken.pipe(Effect.map((apiToken) => fromApiToken({ apiToken }))),
);

/**
 * @hime5 work-metrics.cloudflare-governor-command.cloudflare-governor-command
 * @internal
 */
export const cloudflareGovernorCommand = Command.make(
  "cloudflare-governor",
  { dryRun: dryRunFlag },
  runGovernor,
).pipe(Command.provide(cloudflare));

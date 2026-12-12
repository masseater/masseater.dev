import {
  Array as Arr,
  Config,
  Console,
  DateTime,
  Effect,
  FileSystem,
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
  analyzeWorkerInventory,
  buildSettingsPatch,
  deduplicateDemotionNotifications,
  formatDemotionNotification,
  planDemotions,
  readCloudflareCredentials,
  readObservabilityUsage,
  readWorkerInventory,
  summarizeObservabilityUsage,
} from "#/measure-cloudflare-usage/index.ts";
import type {
  CloudflareCredentials,
  PlannedDemotion,
  WorkerObservabilityRaw,
  WorkerSettingsPatch,
  WorkerSettingsRecord,
} from "#/measure-cloudflare-usage/index.ts";

/** @hime5 work-metrics.cloudflare-governor-command.api */
const API = "https://api.cloudflare.com/client/v4/accounts";

/** @hime5 work-metrics.cloudflare-governor-command.one-day */
const ONE_DAY = 1;

/** @hime5 work-metrics.cloudflare-governor-command.zero */
const ZERO = 0;

/** @hime5 work-metrics.cloudflare-governor-command.gb-digits */
const GB_DIGITS = 3;

/** @hime5 work-metrics.cloudflare-governor-command.dry-run-flag */
const dryRunFlag = Flag.Boolean("dry-run");

/** @hime5 work-metrics.cloudflare-governor-command.daily-limit-gb-config */
const dailyLimitGbConfig = Config.Number("CLOUDFLARE_DAILY_INGESTION_LIMIT_GB").pipe(
  Config.withDefault(DEFAULT_DAILY_LIMIT_GB),
);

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

const readSentKeys = Effect.fn("governor.readState")(function* readSentKeys(
  stateFile: Option.Option<string>,
) {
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

const writeSentKeys = Effect.fn("governor.writeState")(function* writeSentKeys(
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

const putWorkerSettings = Effect.fn("governor.putSettings")(function* putWorkerSettings({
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

const applyDemotions = Effect.fn("governor.applyDemotions")(function* applyDemotions({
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

const emitNotifications = Effect.fn("governor.notify")(function* emitNotifications({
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
  if (toNotify.length === ZERO) {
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

const loadGovernorInputs = Effect.fn("governor.loadInputs")(function* loadGovernorInputs(
  credentials: CloudflareCredentials,
) {
  const now = yield* DateTime.now;
  const dayUtc = DateTime.formatIsoDateUtc(now);
  const since = now.pipe(DateTime.subtract({ days: ONE_DAY }), DateTime.formatIsoDateUtc);
  const entries = yield* readObservabilityUsage({ ...credentials, since, until: dayUtc });
  const records = yield* readWorkerInventory(credentials);
  return { dayUtc, entries, records };
});

const runGovernor = Effect.fn("command.cloudflareGovernor")(function* runGovernor({
  dryRun,
}: Readonly<{
  dryRun: boolean;
}>) {
  const { dailyLimitGb, targetRate, stateFile } = yield* Effect.all(
    {
      dailyLimitGb: dailyLimitGbConfig,
      targetRate: targetRateConfig,
      stateFile: stateFileConfig,
    },
    { concurrency: 1 },
  );
  const credentials = yield* readCloudflareCredentials();
  const { dayUtc, entries, records } = yield* loadGovernorInputs(credentials);
  const plan = planDemotions({
    usage24h: summarizeObservabilityUsage({ entries, windowDays: ONE_DAY }),
    workers: analyzeWorkerInventory(records).workers,
    dailyLimitGb,
    targetSampleRate: targetRate,
  });
  if (!plan.exceeded || plan.demotions.length === ZERO) {
    yield* Console.log(
      `Cloudflare Observability 24h usage ${plan.totalGb24h.toFixed(GB_DIGITS)} GB <= ${plan.dailyLimitGb.toFixed(GB_DIGITS)} GB (or no eligible Workers to demote).`,
    );
    return;
  }
  if (!dryRun) {
    yield* applyDemotions({ credentials, demotions: plan.demotions, records });
  }
  yield* emitNotifications({ dryRun, dayUtc, planned: plan.demotions, stateFile });
});

/**
 * @hime5 work-metrics.cloudflare-governor-command.cloudflare-governor-command
 * @internal
 */
export const cloudflareGovernorCommand = Command.make(
  "cloudflare-governor",
  { dryRun: dryRunFlag },
  runGovernor,
);

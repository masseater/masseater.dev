import { Array as Arr, Number as Num, Option, Predicate, String as Str, pipe } from "effect";

import { BYTES_PER_GB, byBytesThenName } from "./observability-usage.ts";
import type { ObservabilityBucket, ObservabilityUsageReport } from "./observability-usage.ts";
import type { InventoriedWorker, WorkerObservabilityRaw } from "./worker-inventory.ts";

/** @hime5 work-metrics.governor.default-daily-limit-gb */
export const DEFAULT_DAILY_LIMIT_GB = 1.2;

/** @hime5 work-metrics.governor.default-website-daily-limit-gb */
export const DEFAULT_WEBSITE_DAILY_LIMIT_GB = 0.41;

/** @hime5 work-metrics.governor.website-tag */
export const WEBSITE_TAG = "plover-website";

/** @hime5 work-metrics.governor.restore-margin */
const RESTORE_MARGIN = 2;

/** @hime5 work-metrics.governor.default-demoted-sample-rate */
export const DEFAULT_DEMOTED_SAMPLE_RATE = 0.01;

/** @hime5 work-metrics.governor.full-sample-rate */
const FULL_SAMPLE_RATE = 1;

/** @hime5 work-metrics.governor.no-bytes */
const NO_BYTES = 0;

/** @hime5 work-metrics.governor.unsampled-rate */
const UNSAMPLED_RATE = 0;

/** @hime5 work-metrics.governor.no-demotions */
const NO_DEMOTIONS = 0;

/** @hime5 work-metrics.governor.gb-digits */
const GB_DIGITS = 3;

/** @hime5 work-metrics.governor.none-label */
const NONE_LABEL = "off";

/** @hime5 work-metrics.governor.planned-demotion */
export type PlannedDemotion = Readonly<{
  scriptName: string;
  bytes24h: number;
  ingestedGb24h: number;
  beforeLogsRate: Option.Option<number>;
  beforeTracesRate: Option.Option<number>;
  afterRate: number;
}>;

/** @hime5 work-metrics.governor.demotion-record */
export type DemotionRecord = Readonly<{
  rate: number;
  logsRate?: number | undefined;
  tracesRate?: number | undefined;
}>;

/** @hime5 work-metrics.governor.plan-input */
export type PlanDemotionsInput = Readonly<{
  usage24h: ObservabilityUsageReport;
  workers: readonly InventoriedWorker[];
  records?: ReadonlyMap<string, DemotionRecord>;
  dailyLimitGb?: number;
  targetSampleRate?: number;
}>;

/** @hime5 work-metrics.governor.plan-result */
export type DemotionPlan = Readonly<{
  exceeded: boolean;
  totalBytes24h: number;
  totalGb24h: number;
  dailyLimitGb: number;
  projectedBytes24h: number;
  projectedGb24h: number;
  demotions: readonly PlannedDemotion[];
  cleared: readonly string[];
}>;

/** @hime5 work-metrics.governor.settings-patch */
export type WorkerSettingsPatch = Readonly<{
  observability: Readonly<
    WorkerObservabilityRaw & {
      logs: Readonly<
        NonNullable<WorkerObservabilityRaw["logs"]> & {
          head_sampling_rate: number;
        }
      >;
      traces: Readonly<
        NonNullable<WorkerObservabilityRaw["traces"]> & {
          head_sampling_rate: number;
        }
      >;
    }
  >;
}>;

/** @hime5 work-metrics.governor.dedup-input */
export type DeduplicateNotificationsInput = Readonly<{
  planned: readonly PlannedDemotion[];
  sentKeys: ReadonlySet<string> | readonly string[];
  dayUtc: string;
}>;

/** @hime5 work-metrics.governor.dedup-result */
export type DeduplicateNotificationsResult = Readonly<{
  toNotify: readonly PlannedDemotion[];
  nextSentKeys: readonly string[];
}>;

const effectiveRate = (enabled: boolean, rate: Option.Option<number>): Option.Option<number> => {
  if (!enabled) {
    return Option.none();
  }
  return rate.pipe(Option.orElse(() => Option.some(FULL_SAMPLE_RATE)));
};

const rateExceedsTarget = (rate: Option.Option<number>, target: number): boolean =>
  Option.exists(rate, (value) => value > target);

export const projectBytes = (bytes: number, fromRate: number, toRate: number): number => {
  if (fromRate <= UNSAMPLED_RATE) {
    return NO_BYTES;
  }
  return bytes * (toRate / fromRate);
};

const computeSavedBytes = (
  serviceBytes: number,
  maxCurrentRate: number,
  targetSampleRate: number,
): number =>
  Math.max(NO_BYTES, serviceBytes - projectBytes(serviceBytes, maxCurrentRate, targetSampleRate));

export const configuredRateOf = (record: DemotionRecord): number =>
  pipe(
    [record.logsRate, record.tracesRate],
    Arr.filter(Predicate.isNumber),
    Arr.match({ onEmpty: () => FULL_SAMPLE_RATE, onNonEmpty: Arr.max(Num.Order) }),
  );

const restoredBytes =
  (records: ReadonlyMap<string, DemotionRecord>) =>
  (service: ObservabilityBucket): number =>
    pipe(
      Option.fromNullishOr(records.get(service.name)),
      Option.match({
        onNone: () => service.bytes,
        onSome: (record) => projectBytes(service.bytes, record.rate, configuredRateOf(record)),
      }),
    );

const clearedRecords = ({
  usage24h,
  records,
  limitBytes,
}: Readonly<{
  usage24h: ObservabilityUsageReport;
  records: ReadonlyMap<string, DemotionRecord>;
  limitBytes: number;
}>): readonly string[] => {
  const restored = pipe(usage24h.byService, Arr.map(restoredBytes(records)), Num.sumAll);
  if (restored < limitBytes / RESTORE_MARGIN) {
    return Arr.sort([...records.keys()], Str.Order);
  }
  return [];
};

/** @hime5 work-metrics.governor.plan-step */
type PlanStepState = Readonly<{
  projectedBytes: number;
  demotions: readonly PlannedDemotion[];
}>;

const applyWorkerDemotion = ({
  state,
  service,
  worker,
  targetSampleRate,
}: Readonly<{
  state: PlanStepState;
  service: ObservabilityBucket;
  worker: InventoriedWorker;
  targetSampleRate: number;
}>): PlanStepState => {
  const beforeLogsRate = effectiveRate(worker.logsEnabled, worker.logsSampleRate);
  const beforeTracesRate = effectiveRate(worker.tracesEnabled, worker.tracesSampleRate);
  const eligible =
    rateExceedsTarget(beforeLogsRate, targetSampleRate) ||
    rateExceedsTarget(beforeTracesRate, targetSampleRate);
  if (!eligible) {
    return state;
  }
  const maxRate = Math.max(
    Option.getOrElse(beforeLogsRate, () => UNSAMPLED_RATE),
    Option.getOrElse(beforeTracesRate, () => UNSAMPLED_RATE),
  );
  const savedBytes = computeSavedBytes(service.bytes, maxRate, targetSampleRate);
  const demotion: PlannedDemotion = {
    scriptName: worker.scriptName,
    bytes24h: service.bytes,
    ingestedGb24h: service.ingestedGb,
    beforeLogsRate,
    beforeTracesRate,
    afterRate: targetSampleRate,
  };
  return {
    projectedBytes: Math.max(NO_BYTES, state.projectedBytes - savedBytes),
    demotions: [...state.demotions, demotion],
  };
};

const buildWorkerMap = (
  workers: readonly InventoriedWorker[],
): ReadonlyMap<string, InventoriedWorker> =>
  new Map(
    pipe(
      workers,
      Arr.map((worker): readonly [string, InventoriedWorker] => [worker.scriptName, worker]),
    ),
  );

const selectDemotions = ({
  usage24h,
  workers,
  limitBytes,
  targetSampleRate,
}: Readonly<{
  usage24h: ObservabilityUsageReport;
  workers: readonly InventoriedWorker[];
  limitBytes: number;
  targetSampleRate: number;
}>): PlanStepState => {
  const workerMap = buildWorkerMap(workers);
  let state: PlanStepState = { projectedBytes: usage24h.totalBytes, demotions: [] };
  for (const service of Arr.sort(usage24h.byService, byBytesThenName)) {
    if (state.projectedBytes <= limitBytes) {
      break;
    }
    const found = Option.fromNullishOr(workerMap.get(service.name));
    if (Option.isSome(found)) {
      state = applyWorkerDemotion({ state, service, worker: found.value, targetSampleRate });
    }
  }
  return state;
};

/** @hime5 work-metrics.governor.no-records */
const NO_RECORDS: ReadonlyMap<string, DemotionRecord> = new Map();

export const planDemotions = ({
  usage24h,
  workers,
  records = NO_RECORDS,
  dailyLimitGb = DEFAULT_DAILY_LIMIT_GB,
  targetSampleRate = DEFAULT_DEMOTED_SAMPLE_RATE,
}: PlanDemotionsInput): DemotionPlan => {
  const limitBytes = dailyLimitGb * BYTES_PER_GB;
  const totalBytes24h = usage24h.totalBytes;
  const totalGb24h = totalBytes24h / BYTES_PER_GB;
  if (totalBytes24h <= limitBytes) {
    return {
      exceeded: false,
      totalBytes24h,
      totalGb24h,
      dailyLimitGb,
      projectedBytes24h: totalBytes24h,
      projectedGb24h: totalGb24h,
      demotions: [],
      cleared: clearedRecords({ usage24h, records, limitBytes }),
    };
  }
  const finalState = selectDemotions({ usage24h, workers, limitBytes, targetSampleRate });
  return {
    exceeded: true,
    totalBytes24h,
    totalGb24h,
    dailyLimitGb,
    projectedBytes24h: finalState.projectedBytes,
    projectedGb24h: finalState.projectedBytes / BYTES_PER_GB,
    demotions: finalState.demotions,
    cleared: [],
  };
};

export const isWebsite = (worker: Readonly<{ tags: readonly string[] }>): boolean =>
  Arr.contains(worker.tags, WEBSITE_TAG);

export const recordOf = (demotion: PlannedDemotion): DemotionRecord => ({
  rate: demotion.afterRate,
  logsRate: Option.getOrUndefined(demotion.beforeLogsRate),
  tracesRate: Option.getOrUndefined(demotion.beforeTracesRate),
});

export const buildSettingsPatch = (
  currentObservability: Option.Option<WorkerObservabilityRaw>,
  targetSampleRate: number,
): WorkerSettingsPatch => {
  const base = Option.getOrElse(currentObservability, (): WorkerObservabilityRaw => ({}));
  const baseLogs = Option.getOrElse(Option.fromNullishOr(base.logs), () => ({}));
  const baseTraces = Option.getOrElse(Option.fromNullishOr(base.traces), () => ({}));
  return {
    observability: {
      ...base,
      logs: {
        ...baseLogs,
        head_sampling_rate: targetSampleRate,
      },
      traces: {
        ...baseTraces,
        head_sampling_rate: targetSampleRate,
      },
    },
  };
};

const rateKey = (rate: Option.Option<number>): string =>
  Option.match(rate, {
    onNone: () => NONE_LABEL,
    onSome: String,
  });

export const demotionNotificationKey = (dayUtc: string, demotion: PlannedDemotion): string =>
  Arr.join(
    [
      dayUtc,
      demotion.scriptName,
      rateKey(demotion.beforeLogsRate),
      rateKey(demotion.beforeTracesRate),
      String(demotion.afterRate),
    ],
    "|",
  );

export const deduplicateDemotionNotifications = ({
  planned,
  sentKeys,
  dayUtc,
}: DeduplicateNotificationsInput): DeduplicateNotificationsResult => {
  const seen = new Set<string>(sentKeys);
  const toNotify: PlannedDemotion[] = [];
  for (const item of planned) {
    const key = demotionNotificationKey(dayUtc, item);
    if (!seen.has(key)) {
      seen.add(key);
      toNotify.push(item);
    }
  }
  return {
    toNotify,
    nextSentKeys: Arr.sort([...seen], Str.Order),
  };
};

export const formatDemotionNotification = (demotions: readonly PlannedDemotion[]): string => {
  if (demotions.length === NO_DEMOTIONS) {
    return "";
  }
  const lines = pipe(
    demotions,
    Arr.map(
      (item) =>
        `- ${item.scriptName}: ${item.ingestedGb24h.toFixed(GB_DIGITS)} GB (${String(item.bytes24h)} bytes) in 24h | logs ${rateKey(item.beforeLogsRate)} -> ${String(item.afterRate)}, traces ${rateKey(item.beforeTracesRate)} -> ${String(item.afterRate)}`,
    ),
  );
  return Arr.join(["Cloudflare Observability auto-demotion applied:", ...lines], "\n");
};

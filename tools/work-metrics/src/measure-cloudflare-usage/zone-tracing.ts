import { Array as Arr, Number as Num, Option, pipe } from "effect";

import { projectBytes } from "./governor.ts";
import type { DemotionRecord } from "./governor.ts";
import { BYTES_PER_GB } from "./observability-usage.ts";
import type { ObservabilityUsageEntry } from "./observability-usage.ts";

/** @hime5 work-metrics.zone-tracing.traces-dataset */
const TRACES_DATASET = "otel";

/** @hime5 work-metrics.zone-tracing.unnamed-services */
const UNNAMED_SERVICES: readonly string[] = ["", "(none)"];

/** @hime5 work-metrics.zone-tracing.default-daily-limit-gb */
export const DEFAULT_ZONE_DAILY_LIMIT_GB = 0.05;

/** @hime5 work-metrics.zone-tracing.sampling-ratio */
export const ZONE_SAMPLING_RATIO = 0.01;

/** @hime5 work-metrics.zone-tracing.demoted-sampling-ratio */
export const DEMOTED_ZONE_SAMPLING_RATIO = 0.001;

/** @hime5 work-metrics.zone-tracing.restore-margin */
const RESTORE_MARGIN = 2;

/** @hime5 work-metrics.zone-tracing.plan */
export type ZoneTracingPlan = Readonly<{
  bytes24h: number;
  action:
    | Readonly<{ kind: "demote"; record: DemotionRecord }>
    | Readonly<{ kind: "restore" }>
    | Readonly<{ kind: "keep" }>;
}>;

/** @hime5 work-metrics.zone-tracing.plan-input */
export type ZoneTracingInput = Readonly<{
  entries: readonly ObservabilityUsageEntry[];
  record: Option.Option<DemotionRecord>;
  dailyLimitGb: number;
}>;

export const isZoneTraces = ({ dataset, service }: ObservabilityUsageEntry): boolean =>
  dataset === TRACES_DATASET && Arr.contains(UNNAMED_SERVICES, service);

export const zoneDemotionKeyOf = (zoneName: string): string => `zone-tracing:${zoneName}`;

const actionOf = (
  bytes24h: number,
  { record, dailyLimitGb }: ZoneTracingInput,
): ZoneTracingPlan["action"] => {
  const limitBytes = dailyLimitGb * BYTES_PER_GB;
  if (Option.isNone(record)) {
    if (bytes24h > limitBytes) {
      return {
        kind: "demote",
        record: { rate: DEMOTED_ZONE_SAMPLING_RATIO, tracesRate: ZONE_SAMPLING_RATIO },
      };
    }
    return { kind: "keep" };
  }
  if (
    projectBytes(bytes24h, record.value.rate, ZONE_SAMPLING_RATIO) <
    limitBytes / RESTORE_MARGIN
  ) {
    return { kind: "restore" };
  }
  return { kind: "keep" };
};

export const planZoneTracing = (input: ZoneTracingInput): ZoneTracingPlan => {
  const bytes24h = pipe(
    input.entries,
    Arr.filter(isZoneTraces),
    Arr.map(({ bytes }) => bytes),
    Num.sumAll,
  );
  return { bytes24h, action: actionOf(bytes24h, input) };
};

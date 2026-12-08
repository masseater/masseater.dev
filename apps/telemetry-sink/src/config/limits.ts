/** @hime5 telemetry-sink.limits.kib */
const KIB = 1024;

/** @hime5 telemetry-sink.limits.mib */
const MIB = KIB * KIB;

/** @hime5 telemetry-sink.limits.batch-mib */
const BATCH_MIB = 8;

/** @hime5 telemetry-sink.limits.seconds-per-day */
export const SECONDS_PER_DAY = 86_400;

/** @hime5 telemetry-sink.limits.limits */
export const LIMITS = {
  batchBytes: BATCH_MIB * MIB,
  retentionDays: 120,
  requestsPerMinute: 600,
  otlpPerMinute: 20,
} as const;

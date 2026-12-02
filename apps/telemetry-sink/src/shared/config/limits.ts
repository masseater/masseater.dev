const KIB = 1024;
const MIB = KIB * KIB;
const BATCH_MIB = 8;

export const SECONDS_PER_DAY = 86_400;

export const LIMITS = {
  batchBytes: BATCH_MIB * MIB,
  retentionDays: 120,
  requestsPerMinute: 600,
  otlpPerMinute: 20,
  usagePointsPerRequest: 2000,
  usageRowsPerDay: 100_000,
} as const;

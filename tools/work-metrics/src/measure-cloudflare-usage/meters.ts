/** @hime5 work-metrics.meters.meter */
export type Meter = Readonly<{
  name: string;
  dataset: string;
  metric: string;
  dimension: string;
  divisor: number;
}>;

/** @hime5 work-metrics.meters.single-unit */
const SINGLE_UNIT = 1;

/** @hime5 work-metrics.meters.microseconds-per-millisecond */
const MICROSECONDS_PER_MILLISECOND = 1000;

/** @hime5 work-metrics.meters.meters */
export const METERS: readonly Meter[] = [
  {
    name: "workers.requests",
    dataset: "workersInvocationsAdaptive",
    metric: "requests",
    dimension: "scriptName",
    divisor: SINGLE_UNIT,
  },
  {
    name: "workers.cpuMs",
    dataset: "workersInvocationsAdaptive",
    metric: "cpuTimeUs",
    dimension: "scriptName",
    divisor: MICROSECONDS_PER_MILLISECOND,
  },
  {
    name: "durableObjects.requests",
    dataset: "durableObjectsInvocationsAdaptiveGroups",
    metric: "requests",
    dimension: "scriptName",
    divisor: SINGLE_UNIT,
  },
  {
    name: "d1.rowsRead",
    dataset: "d1AnalyticsAdaptiveGroups",
    metric: "rowsRead",
    dimension: "databaseId",
    divisor: SINGLE_UNIT,
  },
  {
    name: "d1.rowsWritten",
    dataset: "d1AnalyticsAdaptiveGroups",
    metric: "rowsWritten",
    dimension: "databaseId",
    divisor: SINGLE_UNIT,
  },
  {
    name: "r2.operations",
    dataset: "r2OperationsAdaptiveGroups",
    metric: "requests",
    dimension: "bucketName",
    divisor: SINGLE_UNIT,
  },
  {
    name: "kv.operations",
    dataset: "kvOperationsAdaptiveGroups",
    metric: "requests",
    dimension: "namespaceId",
    divisor: SINGLE_UNIT,
  },
  {
    name: "queues.operations",
    dataset: "queueMessageOperationsAdaptiveGroups",
    metric: "billableOperations",
    dimension: "queueId",
    divisor: SINGLE_UNIT,
  },
  {
    name: "workersAi.neurons",
    dataset: "aiInferenceAdaptiveGroups",
    metric: "totalNeurons",
    dimension: "modelId",
    divisor: SINGLE_UNIT,
  },
];

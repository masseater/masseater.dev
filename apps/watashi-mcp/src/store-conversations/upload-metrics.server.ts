import { Context } from "effect";

export type MetricsSink = Pick<AnalyticsEngineDataset, "writeDataPoint">;

export class UploadMetrics extends Context.Service<UploadMetrics, MetricsSink>()(
  "watashi-mcp/store-conversations/upload-metrics.server/UploadMetrics",
) {}

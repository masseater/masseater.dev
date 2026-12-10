import { Context } from "effect";

/** @hime5 telemetry-sink.batch-store.limiter */
export type Limiter = Readonly<{
  limit: (options: Readonly<{ key: string }>) => Promise<Readonly<{ success: boolean }>>;
}>;

/** @hime5 telemetry-sink.batch-store.bucket */
export type Bucket = Readonly<{
  put: (key: string, value: ArrayBuffer) => Promise<unknown>;
}>;

/** @hime5 telemetry-sink.batch-store.bindings */
export type TelemetryBindings = Readonly<{
  BUCKET: Bucket;
  LIMITER: Limiter;
  OTLP_LIMITER: Limiter;
}>;

export class BatchStore extends Context.Service<BatchStore, TelemetryBindings>()(
  "telemetry-sink/batch-store/BatchStore",
) {}

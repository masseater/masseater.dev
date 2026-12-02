import { Context } from "effect";

export type Limiter = Readonly<{
  limit: (options: Readonly<{ key: string }>) => Promise<Readonly<{ success: boolean }>>;
}>;

export type Bucket = Readonly<{
  put: (key: string, value: ArrayBuffer) => Promise<unknown>;
}>;

export type TelemetryBindings = Readonly<{
  DB: D1Database;
  BUCKET: Bucket;
  LIMITER: Limiter;
  OTLP_LIMITER: Limiter;
}>;

export class BatchStore extends Context.Service<BatchStore, TelemetryBindings>()(
  "telemetry-sink/shared/lib/batch-store/BatchStore",
) {}

import type { GatewayOptions } from "@r_masseater/masseater-utils/workers-tracing/workers-ai";
import { Context } from "effect";

export type Limiter = Readonly<{
  limit: (options: Readonly<{ key: string }>) => Promise<Readonly<{ success: boolean }>>;
}>;

export type Bucket = Readonly<{
  put: (key: string, value: ArrayBuffer) => Promise<unknown>;
}>;

export type DecisionModel = Readonly<{
  run: (model: string, input: unknown, options: GatewayOptions) => Promise<unknown>;
}>;

export type TelemetryBindings = Readonly<{
  AI: DecisionModel;
  BUCKET: Bucket;
  LIMITER: Limiter;
  OTLP_LIMITER: Limiter;
}>;

export class BatchStore extends Context.Service<BatchStore, TelemetryBindings>()(
  "telemetry-sink/shared/lib/batch-store/BatchStore",
) {}

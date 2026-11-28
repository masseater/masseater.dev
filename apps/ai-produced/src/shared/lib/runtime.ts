import { portfolio } from "@masseater.dev/ui/portfolio";
import { Duration, Layer, ManagedRuntime } from "effect";
import { FetchHttpClient } from "effect/http";
import { OtlpSerialization, OtlpTracer } from "effect/observability";

const EXPORT_INTERVAL = Duration.fromInputUnsafe("2 seconds");
const MAX_BATCH = 64;

const keepAlive = Layer.succeed(FetchHttpClient.RequestInit, { keepalive: true });

const browserTelemetry = OtlpTracer.layer({
  url: portfolio.traces.url,
  resource: { serviceName: portfolio.traces.services["ai-produced"] },
  exportInterval: EXPORT_INTERVAL,
  maxBatchSize: MAX_BATCH,
}).pipe(
  Layer.provide(OtlpSerialization.layerJson),
  Layer.provide(FetchHttpClient.layer),
  Layer.provide(keepAlive),
);

export const browserRuntime = ManagedRuntime.make(browserTelemetry);

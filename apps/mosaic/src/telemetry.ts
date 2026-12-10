import { layerGlobal } from "@effect/opentelemetry/OtelTracer";
import { ManagedRuntime } from "effect";

/**
 * @hime5 mosaic.telemetry.runtime
 * @internal
 */
export const runtime = ManagedRuntime.make(layerGlobal);

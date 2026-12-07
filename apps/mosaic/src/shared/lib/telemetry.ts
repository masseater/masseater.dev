import { layerGlobal } from "@effect/opentelemetry/OtelTracer";
import { ManagedRuntime } from "effect";

/** @internal */
export const runtime = ManagedRuntime.make(layerGlobal);

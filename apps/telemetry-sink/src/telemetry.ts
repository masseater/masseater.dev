import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { BatchStore } from "#/batch-store.ts";
import type { TelemetryBindings } from "#/batch-store.ts";

import { routed } from "./routes.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

/** @hime5 telemetry-sink.telemetry.worker */
const worker: ExportedHandler<TelemetryBindings> = {
  fetch: (request, env) => runLogged(routed(request).pipe(Effect.provideService(BatchStore, env))),
};

export default worker;

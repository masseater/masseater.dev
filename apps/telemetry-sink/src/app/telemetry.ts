import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { Effect, Logger } from "effect";

import { BatchStore } from "#/shared/lib/batch-store.ts";
import type { TelemetryBindings } from "#/shared/lib/batch-store.ts";

import { routed } from "./routes.ts";

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const worker: ExportedHandler<TelemetryBindings> = {
  fetch: (request, env) => runLogged(routed(request).pipe(Effect.provideService(BatchStore, env))),
};

export default worker;

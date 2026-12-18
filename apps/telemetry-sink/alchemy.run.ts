import { demotionsNamespace } from "@masseater.dev/cloudflare-account/demotions";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import TelemetryWorker, { Batches } from "./src/telemetry.worker.ts";

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    yield* Batches;
    const { url } = yield* TelemetryWorker;
    yield* demotionsNamespace();
    yield* requireAppPrefix;
    return { url };
  }),
);

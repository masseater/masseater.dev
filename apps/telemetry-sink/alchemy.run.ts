import { demotionsNamespace } from "@r_masseater/cloudflare-site/demotions-namespace";
import { tracedStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import { Batches, BatchesBeforeJapan } from "./src/batches-bucket.ts";
import TelemetryWorker from "./src/telemetry.worker.ts";

export default Stack(
  APP_NAME,
  tracedStackProps(),
  Effect.gen(function* stack() {
    yield* Batches;
    yield* BatchesBeforeJapan;
    const { url } = yield* TelemetryWorker;
    yield* demotionsNamespace();
    yield* requireAppPrefix;
    return { url };
  }),
);

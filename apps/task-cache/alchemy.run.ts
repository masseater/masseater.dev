import { sampledStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import CacheWorker from "./src/cache.worker.ts";
import {
  Index,
  IndexBeforeJapan,
  Objects,
  ObjectsBeforeJapan,
  RequestMetrics,
} from "./src/resources.ts";

/** @hime5 task-cache.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.01, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* Effect.all([Index, Objects, RequestMetrics, IndexBeforeJapan, ObjectsBeforeJapan], {
      concurrency: 1,
    });
    const { url } = yield* CacheWorker;
    yield* requireAppPrefix;
    return { url };
  }),
);

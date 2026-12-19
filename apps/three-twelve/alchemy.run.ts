import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import { Audio } from "./src/resources.ts";
import ThreeTwelve from "./src/three-twelve.worker.ts";

/** @hime5 three-twelve.alchemy.run.sampling */
const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };

export default Stack(
  APP_NAME,
  sampledStackProps(SAMPLING),
  Effect.gen(function* stack() {
    yield* Audio;
    const { url } = yield* ThreeTwelve;
    yield* requireAppPrefix;
    return { url };
  }),
);

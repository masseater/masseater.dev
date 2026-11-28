import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { startHostSite } from "@masseater.dev/start-site/site";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { HOST } from "./src/shared/config/index.ts";

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* startHostSite(HOST);
    yield* requireAppPrefix;
    return { url };
  }),
);

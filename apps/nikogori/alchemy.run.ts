import { Website } from "@alchemy.run/cloudflare";
import { ownerSiteDefaults } from "@masseater.dev/cloudflare-account/owner-site-defaults";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, BASE_PATH, requireAppPrefix } from "./src/shared/config/index.ts";

const ZONE = "masseater.dev";

const site = Website.StaticSite("Site", {
  ...ownerSiteDefaults,
  logpush: true,
  routes: [{ pattern: `${ZONE}${BASE_PATH}*`, zoneName: ZONE }],
  workersDev: false,
});

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* site;
    yield* requireAppPrefix;
    return { url };
  }),
);

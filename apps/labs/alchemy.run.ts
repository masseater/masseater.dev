import { Website } from "@alchemy.run/cloudflare";
import { ownerSiteDefaults } from "@masseater.dev/cloudflare-account/path-site";
import { bootstrapTracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Array as Arr, Effect, pipe } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import { ZONE, ASSETS_DIR, PAGES } from "./src/config/index.ts";

const route = (path: string): Readonly<{ pattern: string; zoneName: string }> => ({
  pattern: `${ZONE}/${path}*`,
  zoneName: ZONE,
});

/** @hime5 labs.alchemy.run.routes */
const routes = pipe([...PAGES, ASSETS_DIR], Arr.map(route));

/** @hime5 labs.alchemy.run.site */
const site = Website.StaticSite("Labs", { ...ownerSiteDefaults, logpush: true, routes });

export default Stack(
  APP_NAME,
  bootstrapTracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* site;
    yield* requireAppPrefix;
    return { url };
  }),
);

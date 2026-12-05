import { Workers } from "@alchemy.run/cloudflare";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { STATIC_PAGE_HEADERS, assetHeaders } from "@r_masseater/masseater-utils/security-headers";
import { Stack } from "alchemy";
import { Build } from "alchemy/Command";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { BASE_PATH } from "./src/shared/config/base-path.ts";

const COMPATIBILITY = { date: "2026-08-25" } as const;

const SITE_ZONE = "masseater.dev";

const CF_BEACON_TOKEN = "021b4961f3fd419297b186136a5a8a0a";

const landingPage = Effect.gen(function* landingPage() {
  const site = yield* Build("LandingPageBuild", {
    cwd: ".",
    command: "vp build",
    env: { VITE_CF_BEACON_TOKEN: CF_BEACON_TOKEN },
    outdir: "dist/client",
    memo: false,
  });
  return yield* Workers.Worker("LandingPage", {
    compatibility: COMPATIBILITY,
    logpush: true,
    routes: [{ pattern: `${SITE_ZONE}${BASE_PATH}*`, zoneName: SITE_ZONE }],
    assets: {
      directory: site.outdir,
      base: BASE_PATH,
      notFoundHandling: "404-page",
      headers: assetHeaders({ page: STATIC_PAGE_HEADERS, base: BASE_PATH }),
    },
  });
});

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url: landingPageUrl } = yield* landingPage;
    yield* requireAppPrefix;
    return { landingPageUrl };
  }),
);

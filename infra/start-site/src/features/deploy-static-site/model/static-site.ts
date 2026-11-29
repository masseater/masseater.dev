import { Website } from "@alchemy.run/cloudflare";
import { Effect } from "effect";

const ZONE = "masseater.dev";
const CF_BEACON_TOKEN = "021b4961f3fd419297b186136a5a8a0a";
const COMPATIBILITY = { date: "2026-08-25" } as const;

type Surface = Readonly<{
  assets: Readonly<{ htmlHandling: "auto-trailing-slash"; notFoundHandling?: "404-page" }>;
  workersDev: boolean;
}>;

const siteAt = Effect.fn("siteAt")(function* siteAt(
  basePath: string,
  { assets, workersDev }: Surface,
) {
  return yield* Website.StaticSite("Web", {
    env: { VITE_CF_BEACON_TOKEN: CF_BEACON_TOKEN },
    compatibility: COMPATIBILITY,
    logpush: true,
    routes: [{ pattern: `${ZONE}${basePath}*`, zoneName: ZONE }],
    workersDev,
    command: "vp run build",
    outdir: "dist/client",
    assets,
    dev: { command: "vp dev" },
  });
});

export const startStaticSite = Effect.fn("startStaticSite")(function* startStaticSite(
  basePath: string,
) {
  return yield* siteAt(basePath, {
    assets: { htmlHandling: "auto-trailing-slash" },
    workersDev: true,
  });
});

export const startPrerenderedSite = Effect.fn("startPrerenderedSite")(
  function* startPrerenderedSite(basePath: string) {
    return yield* siteAt(basePath, {
      assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
      workersDev: false,
    });
  },
);

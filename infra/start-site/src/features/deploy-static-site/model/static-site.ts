import { Website } from "@alchemy.run/cloudflare";
import { Effect } from "effect";

const ZONE = "masseater.dev";
const CF_BEACON_TOKEN = "021b4961f3fd419297b186136a5a8a0a";
const COMPATIBILITY = { date: "2026-08-25" } as const;

export const startPrerenderedSite = Effect.fn("startPrerenderedSite")(
  function* startPrerenderedSite(basePath: string) {
    return yield* Website.StaticSite("Web", {
      env: { VITE_CF_BEACON_TOKEN: CF_BEACON_TOKEN },
      compatibility: COMPATIBILITY,
      logpush: true,
      routes: [{ pattern: `${ZONE}${basePath}*`, zoneName: ZONE }],
      workersDev: false,
      command: "vp run build",
      outdir: "dist/client",
      assets: { htmlHandling: "auto-trailing-slash", notFoundHandling: "404-page" },
      dev: { command: "vp dev" },
    });
  },
);

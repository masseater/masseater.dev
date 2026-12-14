import { Website } from "@alchemy.run/cloudflare";
import { website } from "@masseater.dev/plover/stack";
import { Effect } from "effect";

/** @hime5 cloudflare-account.path-site.zone */
const ZONE = "masseater.dev";

/** @hime5 cloudflare-account.path-site.plover-cpu-ms */
const PLOVER_CPU_MS = 5000;

/** @hime5 cloudflare-account.path-site.plover-worker */
const PLOVER_WORKER = "Web";

const routesUnder = (basePath: string): { pattern: string; zoneName: string }[] => [
  { pattern: `${ZONE}${basePath}*`, zoneName: ZONE },
];

/** @hime5 cloudflare-account.path-site.path-site */
export type PathSite = Readonly<{
  basePath: string;
  command: string;
  outdir: string;
}>;

export const pathSite = Effect.fn("pathSite")(function* pathSite({
  basePath,
  command,
  outdir,
}: PathSite) {
  return yield* Website.StaticSite("Site", {
    command,
    outdir,
    logpush: true,
    routes: routesUnder(basePath),
    workersDev: false,
    assets: { htmlHandling: "auto-trailing-slash" },
  });
});

export const ploverPathSite = Effect.fn("ploverPathSite")(function* ploverPathSite(
  basePath: string,
  worker: string = PLOVER_WORKER,
) {
  return yield* website(worker, {
    base: `${basePath}/`,
    limits: { cpuMs: PLOVER_CPU_MS },
    routes: routesUnder(basePath),
    workersDev: false,
  });
});

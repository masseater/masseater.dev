import { Website } from "@alchemy.run/cloudflare";
import { compatibility } from "@masseater.dev/plover/stack";
import { Effect } from "effect";

const ZONE = "masseater.dev";

const PLOVER_CPU_MS = 5000;

const PLOVER_WORKER = "Web";

const routesUnder = (basePath: string): { pattern: string; zoneName: string }[] => [
  { pattern: `${ZONE}${basePath}*`, zoneName: ZONE },
];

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
  return yield* Website.Vite(worker, {
    compatibility: { date: compatibility.date, flags: [...compatibility.flags] },
    limits: { cpuMs: PLOVER_CPU_MS },
    logpush: true,
    routes: routesUnder(basePath),
    workersDev: false,
  });
});

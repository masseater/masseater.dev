import { Website } from "@alchemy.run/cloudflare";
import { Effect } from "effect";

const ZONE = "masseater.dev";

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
    routes: [{ pattern: `${ZONE}${basePath}*`, zoneName: ZONE }],
    workersDev: false,
    assets: { htmlHandling: "auto-trailing-slash" },
  });
});

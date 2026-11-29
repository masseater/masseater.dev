import { pathSite } from "@masseater.dev/cloudflare-account/path-site";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, BASE_PATH, OUTDIR, requireAppPrefix } from "./src/shared/config/index.ts";

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* pathSite({
      basePath: BASE_PATH,
      command: "node bin/write-site.ts",
      outdir: OUTDIR,
    });
    yield* requireAppPrefix;
    return { url };
  }),
);

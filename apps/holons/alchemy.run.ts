import { pathSite } from "@r_masseater/cloudflare-site/path-site";
import { tracedStackProps } from "@r_masseater/cloudflare-site/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/app-name.ts";
import { BASE_PATH, OUTDIR } from "./src/config/index.ts";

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

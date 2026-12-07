import { Workers } from "@alchemy.run/cloudflare";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Build } from "alchemy/Command";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { ZONE } from "./src/shared/config/cloudflare.ts";
import { BASE_PATH } from "./src/shared/config/site-base-path.ts";

const web = Effect.gen(function* web() {
  const site = yield* Build("WebBuild", {
    command: "vp run build",
    outdir: "dist/client",
    memo: false,
  });
  return yield* Workers.Worker("Web", {
    limits: { cpuMs: 3300 },
    main: "./src/app/web.ts",
    logpush: true,
    routes: [{ pattern: `${ZONE}${BASE_PATH}*`, zoneName: ZONE }],
    assets: {
      directory: site.outdir,
      base: BASE_PATH,
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
  });
});

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* web;
    yield* requireAppPrefix;
    return { url };
  }),
);

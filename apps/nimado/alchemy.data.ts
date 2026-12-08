import { Workers } from "@alchemy.run/cloudflare";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { DATA_DIR, DATA_WORKER } from "@masseater.dev/nimado";
import { SECURITY_HEADERS } from "@r_masseater/workers-otel/security-headers";
import { headerLines } from "@r_masseater/workers-otel/security-headers/static";
import { Stack } from "alchemy";
import { Array as Arr, Effect, pipe } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { BASE_PATH } from "./src/shared/config/base-path.ts";
import { ZONE } from "./src/shared/config/cloudflare.ts";

/** @hime5 nimado.alchemy.data.published-dir */
const PUBLISHED_DIR = "./published";

/** @hime5 nimado.alchemy.data.data-cache-control */
const DATA_CACHE_CONTROL = "public, max-age=600";

/** @hime5 nimado.alchemy.data.data-headers */
const DATA_HEADERS = pipe(
  [
    `${BASE_PATH}/${DATA_DIR}/*`,
    ...headerLines(SECURITY_HEADERS),
    `  Cache-Control: ${DATA_CACHE_CONTROL}`,
    "",
  ],
  Arr.join("\n"),
);

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* Workers.Worker("Data", {
      name: DATA_WORKER,
      logpush: true,
      routes: [{ pattern: `${ZONE}${BASE_PATH}/${DATA_DIR}/*`, zoneName: ZONE }],
      assets: {
        directory: PUBLISHED_DIR,
        base: BASE_PATH,
        headers: DATA_HEADERS,
      },
    });
    yield* requireAppPrefix;
    return { url };
  }),
);

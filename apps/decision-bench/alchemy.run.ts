import { Website } from "@alchemy.run/cloudflare";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { compatibility } from "@masseater.dev/plover/stack";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, requireAppPrefix } from "./src/shared/config/app-name.ts";
import { BASE_PATH } from "./src/shared/config/base-path.ts";

const ZONE = "masseater.dev";

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    const { url } = yield* Website.Vite("Web", {
      compatibility: { date: compatibility.date, flags: [...compatibility.flags] },
      limits: { cpuMs: 1000 },
      logpush: true,
      routes: [{ pattern: `${ZONE}${BASE_PATH}*`, zoneName: ZONE }],
      workersDev: false,
    });
    yield* requireAppPrefix;
    return { url };
  }),
);

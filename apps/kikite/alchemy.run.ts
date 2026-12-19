import { ownerAccess } from "@masseater.dev/cloudflare-account/owner-access";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";

import { APP_NAME, PREFIX, requireAppPrefix } from "./src/app-name.ts";
import { HOST } from "./src/config/index.ts";
import Kikite from "./src/kikite.worker.ts";

export default Stack(
  APP_NAME,
  tracedStackProps,
  Effect.gen(function* stack() {
    yield* ownerAccess({
      id: "KikiteAccess",
      name: `${PREFIX}access`,
      host: HOST,
      loopbackClients: false,
    });
    const { url } = yield* Kikite;
    yield* requireAppPrefix;
    return { url };
  }),
);

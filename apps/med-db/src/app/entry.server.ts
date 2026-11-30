import { server } from "@masseater.dev/plover/worker";
import { Layer } from "effect";

import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./app.ts";
import { medDbHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({
  pages: { root: App, routes: AppRoute },
  http: medDbHttp,
  layer: Layer.empty,
});

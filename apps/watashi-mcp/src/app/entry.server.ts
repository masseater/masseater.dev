import { server } from "@masseater.dev/plover/worker";
import { Layer } from "effect";

import { AppRoute } from "#/shared/config/index.ts";

import { App } from "./app.ts";
import { watashiHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({
  pages: { root: App, routes: AppRoute },
  http: watashiHttp,
  layer: Layer.empty,
});

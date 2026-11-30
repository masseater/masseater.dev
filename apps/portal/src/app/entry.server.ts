import { server } from "@masseater.dev/plover/worker";
import { securityHeaders } from "security-headers/http";

import { upstreamsLayer } from "#/shared/api/index.server.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./app.ts";

/** @stability experimental */
export const worker = server({
  pages: { root: App, routes: AppRoute },
  http: securityHeaders,
  layer: upstreamsLayer,
});

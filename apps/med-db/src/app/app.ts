import { pages } from "@masseater.dev/plover";
import { EMBEDDED_VIDEO_SOURCES } from "security-headers";

import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./root.ts";

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  csp: EMBEDDED_VIDEO_SOURCES,
  published: true,
});

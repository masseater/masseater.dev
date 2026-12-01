import { MED_DB_SITE } from "@masseater.dev/cloudflare-account/bucket-site";
import { pages } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./root.ts";

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  csp: MED_DB_SITE.sources,
  published: true,
});

import { FailedPage } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";
import { EMBEDDED_VIDEO_SOURCES } from "@r_masseater/workers-otel/security-headers";
import { data as prerendered } from "virtual:med-db/pages";

import { AppRoute } from "#/routes/index.ts";
import { messages, Missing } from "#/ui/index.ts";

import { catalogPages } from "./catalog-pages.ts";
import { detailPages } from "./detail-pages.ts";
import { SiteShell } from "./shell/index.ts";
import { missingHead, SITE, VISIBILITY } from "./site.ts";

/**
 * @hime5 med-db.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: SiteShell,
  pages: { ...catalogPages, ...detailPages },
  notFound: { head: missingHead, view: Missing },
  i18n: messages,
  site: SITE,
  error: FailedPage,
  visibility: VISIBILITY,
  csp: EMBEDDED_VIDEO_SOURCES,
  prerender: prerendered,
  published: true,
});

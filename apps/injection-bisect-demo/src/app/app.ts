import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { siteStageShell, STAGE_SOURCES } from "@masseater.dev/effect-ui";
import { page, pages } from "@masseater.dev/plover";
import { BROWSER_SOURCES } from "@r_masseater/injection-bisect";

import { InspectPage } from "#/pages/inspect/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { WHY_COPY, WhyPage } from "#/pages/why/index.ts";
import { AppRoute, BASE_PATH, COPY } from "#/shared/config/index.ts";

/** @stability experimental */
export const app = pages(AppRoute, {
  shell: siteStageShell(AppRoute),
  pages: {
    Inspect: page(InspectPage, {
      head: () => ({ title: COPY.title, description: COPY.description }),
    }),
    Why: page(WhyPage, { head: () => ({ title: WHY_COPY.title, description: COPY.description }) }),
  },
  notFound: { head: { title: COPY.notFound, description: COPY.description }, view: NotFoundPage },
  ...pathSitePages({ basePath: BASE_PATH, name: COPY.title, indexed: true }),
  csp: { ...STAGE_SOURCES, ...BROWSER_SOURCES },
  prerender: [AppRoute.print(AppRoute.Inspect()), AppRoute.print(AppRoute.Why())],
});

import { FailedPage } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";

import { NotFound } from "#/features/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

import { entryPages } from "./entry-pages.ts";
import { PortfolioShell } from "./portfolio-shell.ts";
import { preload } from "./preload.ts";
import { sectionPages } from "./section-pages.ts";
import { CSP, NOT_FOUND_HEAD, PRERENDER, SITE, VISIBILITY } from "./site-options.ts";
import { transitionTypes } from "./transition-types.ts";

/** @hime5 portfolio.app.app @stability experimental */
export const app = pages(AppRoute, {
  shell: PortfolioShell,
  pages: { ...sectionPages, ...entryPages },
  notFound: { head: NOT_FOUND_HEAD, view: NotFound },
  site: SITE,
  error: FailedPage,
  visibility: VISIBILITY,
  csp: CSP,
  transitionTypes,
  preload,
  prerender: PRERENDER,
  published: true,
});

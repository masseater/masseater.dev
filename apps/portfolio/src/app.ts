import { pages } from "@masseater.dev/plover";
import { FailedPage } from "@masseater.dev/plover/ui";

import { AppRoute, messages } from "#/config/index.ts";
import { NotFound } from "#/not-found/index.ts";

import { entryPages } from "./entry-pages.ts";
import { PortfolioShell } from "./portfolio-shell.ts";
import { preload } from "./preload.ts";
import { sectionPages } from "./section-pages.ts";
import { CSP, notFoundHead, PRERENDER, SITE, VISIBILITY } from "./site-options.ts";
import { theme } from "./theme.ts";
import { transitionTypes } from "./transition-types.ts";

/**
 * @hime5 portfolio.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: PortfolioShell,
  pages: { ...sectionPages, ...entryPages },
  notFound: { head: notFoundHead, view: NotFound },
  i18n: messages,
  site: SITE,
  error: FailedPage,
  visibility: VISIBILITY,
  csp: CSP,
  transitionTypes,
  theme,
  preload,
  prerender: PRERENDER,
  published: true,
});

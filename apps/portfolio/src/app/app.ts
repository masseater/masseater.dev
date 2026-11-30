import { routedSite } from "@masseater.dev/effect-ui";

import { SiteLayout } from "#/app/shell/site-layout.ts";
import { HomePage } from "#/pages/home/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteValue } from "#/shared/config/index.ts";

import { headOf } from "./head.ts";
import { isMissing, resolve, sectionOf } from "./resolve.ts";
import { sitePage } from "./site-page.ts";
import { transitionTypes } from "./transition-types.ts";

const NOT_FOUND_STATUS = 404;

const OK_STATUS = 200;

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  transitionTypes,
  page: (html, route) => {
    const resolved = resolve(route);
    if (resolved.kind === "home") {
      return HomePage(html);
    }
    return SiteLayout({
      html,
      page: AppRoute.printPath(route),
      current: sectionOf(resolved),
      children: [sitePage(html, resolved)],
    });
  },
});

/** @stability experimental */
export const statusOf = (route: AppRouteValue): number => {
  if (isMissing(resolve(route))) {
    return NOT_FOUND_STATUS;
  }
  return OK_STATUS;
};

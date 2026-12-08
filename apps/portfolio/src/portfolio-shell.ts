import { layout } from "@masseater.dev/plover";

import { AppRoute } from "#/config/index.ts";

import { headOf } from "./head.ts";
import { resolve, sectionOf } from "./resolve.ts";
import { SiteLayout } from "./shell/index.ts";

/** @stability experimental */
export const PortfolioShell = layout(AppRoute, {
  name: "PortfolioShell",
  head: headOf,
  view: (html, page, route) => {
    const resolved = resolve(route);
    if (resolved.kind === "home") {
      return page;
    }
    return SiteLayout({
      html,
      page: AppRoute.printPath(route),
      current: sectionOf(resolved),
      children: [page],
    });
  },
});

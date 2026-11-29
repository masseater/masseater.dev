import { routedSite } from "@masseater.dev/effect-ui";

import { DemoPage } from "#/pages/demo/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

import { headOf } from "./head.ts";

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  page: (html, route) =>
    AppRoute.match(route, {
      Demo: () => DemoPage(html, { key: "demo", props: {} }),
      NotFound: () => NotFoundPage(html),
      Unknown: () => NotFoundPage(html),
    }),
});

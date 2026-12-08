import { layout } from "@masseater.dev/plover";
import { WikiLayout } from "@masseater.dev/sloppedia";

import { AppRoute } from "#/routes.ts";
import { articleTimes } from "#/wiki-page/index.ts";
import { wiki } from "#/wiki/index.ts";

/** @stability experimental */
export const WikiShell = layout(AppRoute, {
  name: "WikiShell",
  head: (route) =>
    AppRoute.match(route, {
      Article: ({ params }) => articleTimes(params.slug),
      Main: () => [],
      Categories: () => [],
      Unknown: () => [],
    }),
  view: (html, page) => WikiLayout({ html, config: wiki, children: [page] }),
});

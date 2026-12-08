import { layout } from "@masseater.dev/plover";
import { WikiLayout } from "@masseater.dev/sloppedia";

import { articleTimes } from "#/features/wiki/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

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

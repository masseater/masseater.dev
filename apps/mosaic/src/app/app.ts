import { routedSite } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { CreditsPage } from "#/pages/credits/index.ts";
import { GalleryPage } from "#/pages/gallery/index.ts";
import { MosaicPage } from "#/pages/mosaic/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

import { headOf } from "./head.ts";

const seedKey = (seed: Option.Option<number>): string =>
  Option.match(seed, { onNone: () => "", onSome: (value) => `${value}` });

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: headOf,
  page: (html, route) =>
    AppRoute.match(route, {
      Gallery: () => GalleryPage(html),
      Mosaic: (mosaic) =>
        MosaicPage(html, {
          key: `${mosaic.params.slug}:${seedKey(Option.fromUndefinedOr(mosaic.search.seed))}`,
          props: { route: mosaic },
        }),
      Credits: (credits) =>
        CreditsPage(html, { key: AppRoute.printPath(credits), props: { route: credits } }),
      NotFound: () => NotFoundPage(html),
      Unknown: () => NotFoundPage(html),
    }),
});

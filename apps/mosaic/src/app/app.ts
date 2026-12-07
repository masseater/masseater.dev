import { Html } from "@effect/ui/html";
import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { pages } from "@masseater.dev/plover";
import { Option, Schema } from "effect";

import { CreditsPage } from "#/pages/credits/index.ts";
import { GALLERY_TITLE, GalleryPage } from "#/pages/gallery/index.ts";
import { MosaicPage } from "#/pages/mosaic/index.ts";
import { NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute, BASE_PATH, PRERENDERED } from "#/shared/config/index.ts";

import { cardOf, headOf } from "./head.ts";

const seedKey = (seed: number | undefined): string =>
  Option.match(Option.fromUndefinedOr(seed), { onNone: () => "", onSome: (value) => `${value}` });

const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  head: ({ props }) => cardOf(props.route),
  view: (html) =>
    AppRoute.match(html.props.route, {
      Gallery: () => GalleryPage(html),
      Mosaic: (mosaic) =>
        MosaicPage(html, {
          key: `${mosaic.params.slug}:${seedKey(mosaic.search.seed)}`,
          props: { route: mosaic },
        }),
      Credits: (credits) =>
        CreditsPage(html, { key: AppRoute.printPath(credits), props: { route: credits } }),
      NotFound: () => NotFoundPage(html),
      Unknown: () => NotFoundPage(html),
    }),
});

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  ...pathSitePages({ basePath: BASE_PATH, name: GALLERY_TITLE, indexed: false }),
  head: headOf,
  prerender: PRERENDERED,
});

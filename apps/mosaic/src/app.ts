import { pathSitePages, pathSiteTheme } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";
import { Option } from "effect";

import { AppRoute, BASE_PATH, PRERENDERED, messages } from "#/config/index.ts";
import { CreditsPage } from "#/credits/index.ts";
import { GalleryPage } from "#/gallery/index.ts";
import { MosaicPage } from "#/mosaic-page/index.ts";
import { NotFoundPage } from "#/not-found/index.ts";

import { creditsHead, galleryHead, mosaicPageHead, notFoundHead } from "./head.ts";
import { MosaicShell } from "./shell.ts";

const seedKey = (seed: number | undefined): string =>
  Option.match(Option.fromUndefinedOr(seed), { onNone: () => "", onSome: (value) => `${value}` });

/**
 * @hime5 mosaic.app.app
 * @stability experimental
 */
export const app = pages(AppRoute, {
  shell: MosaicShell,
  pages: {
    Gallery: page(GalleryPage, { head: galleryHead }),
    Mosaic: page(MosaicPage, {
      props: (route) => ({ route }),
      key: ({ params, search }) => `${params.slug}:${seedKey(search.seed)}`,
      head: mosaicPageHead,
      prefetch: false,
    }),
    Credits: page(CreditsPage, {
      props: (route) => ({ route }),
      key: (route) => AppRoute.printPath(route),
      head: creditsHead,
      prefetch: false,
    }),
  },
  notFound: { head: notFoundHead, view: NotFoundPage },
  i18n: messages,
  theme: pathSiteTheme,
  ...pathSitePages({
    basePath: BASE_PATH,
    name: messages.text("galleryTitle"),
    indexed: false,
    routes: ["/", "/:slug", "/:slug/credits"],
  }),
  prerender: PRERENDERED,
});

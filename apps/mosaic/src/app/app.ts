import { pathSitePages } from "@masseater.dev/cloudflare-account/path-site-pages";
import { page, pages } from "@masseater.dev/plover";
import { Option } from "effect";

import { CreditsPage } from "#/features/credits/index.ts";
import { GALLERY_TITLE, GalleryPage } from "#/features/gallery/index.ts";
import { MosaicPage } from "#/features/mosaic/index.ts";
import { NotFoundPage } from "#/features/not-found/index.ts";
import { AppRoute, BASE_PATH, PRERENDERED } from "#/shared/config/index.ts";

import { NOT_FOUND_HEAD, creditsHead, galleryHead, mosaicPageHead } from "./head.ts";
import { MosaicShell } from "./shell.ts";

const seedKey = (seed: number | undefined): string =>
  Option.match(Option.fromUndefinedOr(seed), { onNone: () => "", onSome: (value) => `${value}` });

/** @hime5 mosaic.app.app @stability experimental */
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
  notFound: { head: NOT_FOUND_HEAD, view: NotFoundPage },
  ...pathSitePages({ basePath: BASE_PATH, name: GALLERY_TITLE, indexed: false }),
  prerender: PRERENDERED,
});

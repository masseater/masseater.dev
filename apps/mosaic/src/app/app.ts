import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";
import { routedSite, siteHead } from "@masseater.dev/effect-ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Option, pipe } from "effect";

import { mosaicTitle } from "#/entities/mosaic/index.ts";
import { CreditsPage, creditsHead, creditsTitle } from "#/pages/credits/index.ts";
import { GALLERY_TITLE, GalleryPage, galleryHead } from "#/pages/gallery/index.ts";
import { MosaicPage, bundledPreview, mosaicHead } from "#/pages/mosaic/index.ts";
import { NOT_FOUND, NotFoundPage } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const rootHead: readonly HtmlHead.Entry[] = [
  ...siteHead({ name: GALLERY_TITLE, extra: [] }),
  Head.title(GALLERY_TITLE),
];

const cover = pipe(
  Array.head(CHARACTERS),
  Option.flatMap(({ slug }) => bundledPreview(slug).card),
);

const pageHeadOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Gallery: () => galleryHead(cover),
    Mosaic: ({ params }) => [
      ...mosaicHead(bundledPreview(params.slug)),
      Head.title(mosaicTitle(params.slug)),
    ],
    Credits: ({ params }) => [
      ...creditsHead({ slug: params.slug, mosaic: bundledPreview(params.slug).card }),
      Head.title(creditsTitle(params.slug)),
    ],
    NotFound: () => [Head.title(NOT_FOUND)],
    Unknown: () => [Head.title(NOT_FOUND)],
  });

const seedKey = (seed: Option.Option<number>): string =>
  Option.match(seed, { onNone: () => "", onSome: (value) => `${value}` });

/** @stability experimental */
export const App = routedSite({
  routes: AppRoute,
  head: (route) => [...rootHead, ...pageHeadOf(route)],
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

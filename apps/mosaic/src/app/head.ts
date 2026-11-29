import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";

import { mosaicTitle } from "#/entities/mosaic/index.ts";
import { creditsHead, creditsTitle } from "#/pages/credits/index.ts";
import { galleryHead } from "#/pages/gallery/index.ts";
import { bundledPreview, mosaicHead } from "#/pages/mosaic/index.ts";
import { NOT_FOUND } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

import { cover, rootHead } from "./root-head.ts";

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

/** @stability experimental */
export const headOf = (route: AppRouteType): readonly HtmlHead.Entry[] => [
  ...rootHead,
  ...pageHeadOf(route),
];

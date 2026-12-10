import type { PageHead } from "@masseater.dev/plover";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Option, pipe } from "effect";
import type { HtmlHead } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import type { AppRouteType, CreditsRoute, MosaicRoute } from "#/config/index.ts";
import { creditsTitle } from "#/credits/index.ts";
import { GALLERY_DESCRIPTION, GALLERY_TITLE } from "#/gallery/index.ts";
import { cardHead, mosaicHead } from "#/mosaic-page/index.ts";
import { mosaicTitle } from "#/mosaic/index.ts";
import { NOT_FOUND } from "#/not-found/index.ts";

const characterName = (slug: string): string =>
  pipe(
    Arr.findFirst(CHARACTERS, (character) => character.slug === slug),
    Option.match({ onNone: () => slug, onSome: ({ name }) => name }),
  );

/**
 * @hime5 mosaic.head.not-found-head
 * @stability experimental
 */
export const NOT_FOUND_HEAD: PageHead = { title: NOT_FOUND, description: GALLERY_DESCRIPTION };

/** @stability experimental */
export const galleryHead = (): PageHead => ({
  title: GALLERY_TITLE,
  description: GALLERY_DESCRIPTION,
});

/** @stability experimental */
export const mosaicPageHead = ({ params }: typeof MosaicRoute.Type): PageHead => ({
  title: mosaicTitle(params.slug),
  description: `動画のサムネイルを一枚ずつ並べて描いた${characterName(params.slug)}`,
});

/** @stability experimental */
export const creditsHead = ({ params }: typeof CreditsRoute.Type): PageHead => ({
  title: creditsTitle(params.slug),
  description: `${mosaicTitle(params.slug)} に使用したサムネイルの動画と作者の一覧`,
});

/** @hime5 mosaic.head.cover */
const cover = pipe(
  Arr.head(CHARACTERS),
  Option.match({
    onNone: (): readonly HtmlHead.Entry[] => [],
    onSome: ({ slug }) => cardHead(slug),
  }),
);

/** @stability experimental */
export const cardOf = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Gallery: () => cover,
    Mosaic: ({ params }) => mosaicHead(params.slug),
    Credits: ({ params }) => cardHead(params.slug),
    Unknown: (): readonly HtmlHead.Entry[] => [],
  });

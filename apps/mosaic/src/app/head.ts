import type { HtmlHead } from "@effect/ui/html";
import type { PageHead } from "@masseater.dev/plover";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Option, pipe } from "effect";

import { mosaicTitle } from "#/entities/mosaic/index.ts";
import { creditsTitle } from "#/pages/credits/index.ts";
import { GALLERY_DESCRIPTION, GALLERY_TITLE } from "#/pages/gallery/index.ts";
import { cardHead, mosaicHead } from "#/pages/mosaic/index.ts";
import { NOT_FOUND } from "#/pages/not-found/index.ts";
import { AppRoute } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const characterName = (slug: string): string =>
  pipe(
    Arr.findFirst(CHARACTERS, (character) => character.slug === slug),
    Option.match({ onNone: () => slug, onSome: ({ name }) => name }),
  );

/** @stability experimental */
export const headOf = (route: AppRouteType): PageHead =>
  AppRoute.match(route, {
    Gallery: () => ({ title: GALLERY_TITLE, description: GALLERY_DESCRIPTION }),
    Mosaic: ({ params }) => ({
      title: mosaicTitle(params.slug),
      description: `動画のサムネイルを一枚ずつ並べて描いた${characterName(params.slug)}`,
    }),
    Credits: ({ params }) => ({
      title: creditsTitle(params.slug),
      description: `${mosaicTitle(params.slug)} に使用したサムネイルの動画と作者の一覧`,
    }),
    NotFound: () => ({ title: NOT_FOUND, description: GALLERY_DESCRIPTION }),
    Unknown: () => ({ title: NOT_FOUND, description: GALLERY_DESCRIPTION }),
  });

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
    NotFound: (): readonly HtmlHead.Entry[] => [],
    Unknown: (): readonly HtmlHead.Entry[] => [],
  });

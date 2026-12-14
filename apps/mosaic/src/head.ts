import type { PageHead } from "@masseater.dev/plover";
import { verbatim } from "@masseater.dev/plover";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array as Arr, Option, pipe } from "effect";
import type { HtmlHead } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import type { AppRouteType, CreditsRoute, MosaicRoute } from "#/config/index.ts";
import { creditsTitle } from "#/credits/index.ts";
import { messages } from "#/messages.ts";
import { cardHead, mosaicHead } from "#/mosaic-page/index.ts";
import { mosaicTitle } from "#/mosaic/index.ts";

const characterName = (slug: string): string =>
  pipe(
    Arr.findFirst(CHARACTERS, (character) => character.slug === slug),
    Option.match({ onNone: () => slug, onSome: ({ name }) => name }),
  );

/** @stability experimental */
export const notFoundHead = (): PageHead => ({
  title: messages.text("notFound"),
  description: messages.text("galleryDescription"),
});

/** @stability experimental */
export const galleryHead = (): PageHead => ({
  title: messages.text("galleryTitle"),
  description: messages.text("galleryDescription"),
});

/** @stability experimental */
export const mosaicPageHead = ({ params }: typeof MosaicRoute.Type): PageHead => ({
  title: verbatim(mosaicTitle(params.slug)),
  description: messages.text("mosaicDescription", { character: characterName(params.slug) }),
});

/** @stability experimental */
export const creditsHead = ({ params }: typeof CreditsRoute.Type): PageHead => ({
  title: creditsTitle(params.slug),
  description: messages.text("creditsDescription", { mosaic: mosaicTitle(params.slug) }),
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

import { HtmlHead } from "@effect/ui/html";
import { Array, Option, pipe } from "effect";

import { bundledMosaic, mosaicTitle, slugFile, variantFile } from "#/entities/mosaic/index.ts";
import type { Mosaic } from "#/entities/mosaic/index.ts";
import { BASE_PATH, SITE_ORIGIN } from "#/shared/config/index.ts";
import { optionalCardHead } from "#/shared/lib/card.ts";
import type { Card } from "#/shared/lib/card.ts";

const OVERVIEW = 0;
const BEST_VARIANT = 0;
const BLOCK_FILE = 2;

export interface Preview {
  readonly images: readonly string[];
  readonly card: Option.Option<Card>;
}

type Found = Readonly<{ slug: string; mosaic: Mosaic }>;

const overviewImages = (found: Found): readonly string[] =>
  pipe(
    Array.get(found.mosaic.levels, OVERVIEW),
    Option.map((level) =>
      pipe(
        level.blocks,
        Array.map((block) => variantFile(found)(BEST_VARIANT, block[BLOCK_FILE])),
      ),
    ),
    Option.getOrElse((): readonly string[] => []),
  );

const cardOf = ({ mosaic, slug }: Found): Card => ({
  title: mosaicTitle(slug),
  description: `動画のサムネイルを一枚ずつ並べて描いた${mosaic.character}`,
  image: `${SITE_ORIGIN}${slugFile({ slug, file: mosaic.og })}`,
  url: `${SITE_ORIGIN}${BASE_PATH}/${slug}`,
});

export const bundledPreview = (slug: string): Preview => {
  const mosaic = bundledMosaic(slug);
  return {
    images: Option.match(mosaic, {
      onNone: (): readonly string[] => [],
      onSome: (found) => overviewImages({ slug, mosaic: found }),
    }),
    card: pipe(
      mosaic,
      Option.map((found) => cardOf({ slug, mosaic: found })),
    ),
  };
};

const preloadLink = (href: string): HtmlHead.Entry =>
  HtmlHead.link({ rel: "preload", as: "image", href });

/** @stability experimental */
export const mosaicHead = ({ images, card }: Preview): readonly HtmlHead.Entry[] => [
  ...optionalCardHead(card),
  ...pipe(images, Array.map(preloadLink)),
];

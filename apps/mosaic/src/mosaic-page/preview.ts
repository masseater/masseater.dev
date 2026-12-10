import { Array, Option, pipe } from "effect";
import { HtmlHead } from "effect/ui/html";

import { SITE_ORIGIN } from "#/config/index.ts";
import { bundledMosaic, slugFile, variantFile } from "#/mosaic/index.ts";
import type { Mosaic } from "#/mosaic/index.ts";

/** @hime5 mosaic.preview.overview */
const OVERVIEW = 0;

/** @hime5 mosaic.preview.best-variant */
const BEST_VARIANT = 0;

/** @hime5 mosaic.preview.block-file */
const BLOCK_FILE = 2;

/** @hime5 mosaic.preview.found */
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

const cardImage = ({ slug, mosaic }: Found): HtmlHead.Entry =>
  HtmlHead.meta({
    property: "og:image",
    content: `${SITE_ORIGIN}${slugFile({ slug, file: mosaic.og })}`,
  });

const preloadLink = (href: string): HtmlHead.Entry =>
  HtmlHead.link({ rel: "preload", as: "image", href });

const found = (slug: string): Option.Option<Found> =>
  pipe(
    bundledMosaic(slug),
    Option.map((mosaic) => ({ slug, mosaic })),
  );

/** @stability experimental */
export const cardHead = (slug: string): readonly HtmlHead.Entry[] =>
  pipe(found(slug), Option.map(cardImage), Option.toArray);

/** @stability experimental */
export const mosaicHead = (slug: string): readonly HtmlHead.Entry[] =>
  Option.match(found(slug), {
    onNone: (): readonly HtmlHead.Entry[] => [],
    onSome: (mosaic) => [
      cardImage(mosaic),
      ...pipe(overviewImages(mosaic), Array.map(preloadLink)),
    ],
  });

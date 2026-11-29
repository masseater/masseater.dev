import type { HtmlHead } from "@effect/ui/html";
import { Option, pipe } from "effect";

import { mosaicTitle } from "#/entities/mosaic/index.ts";
import { BASE_PATH, SITE_ORIGIN } from "#/shared/config/index.ts";
import { optionalCardHead } from "#/shared/lib/card.ts";
import type { Card } from "#/shared/lib/card.ts";

/** @stability experimental */
export const creditsTitle = (slug: string): string => `${mosaicTitle(slug)} のクレジット`;

const creditsCard = (slug: string, mosaic: Card): Card => ({
  title: creditsTitle(slug),
  description: `${mosaic.title} に使用したサムネイルの動画と作者の一覧`,
  image: mosaic.image,
  url: `${SITE_ORIGIN}${BASE_PATH}/${slug}/credits`,
});

/** @stability experimental */
export const creditsHead = ({
  slug,
  mosaic,
}: Readonly<{ slug: string; mosaic: Option.Option<Card> }>): readonly HtmlHead.Entry[] =>
  optionalCardHead(
    pipe(
      mosaic,
      Option.map((card) => creditsCard(slug, card)),
    ),
  );

import type { HtmlHead } from "@effect/ui/html";
import { Option, pipe } from "effect";

import { BASE_PATH, SITE_ORIGIN } from "#/shared/config/index.ts";
import { optionalCardHead } from "#/shared/lib/card.ts";
import type { Card } from "#/shared/lib/card.ts";

import { GALLERY_TITLE } from "./title.ts";

const galleryCard = (cover: Card): Card => ({
  title: GALLERY_TITLE,
  description:
    "キャラクターの公式イラストを、そのキャラクターを使った動画のサムネイルだけで組んだモザイクアート",
  image: cover.image,
  url: `${SITE_ORIGIN}${BASE_PATH}/`,
});

/** @stability experimental */
export const galleryHead = (cover: Option.Option<Card>): readonly HtmlHead.Entry[] =>
  optionalCardHead(pipe(cover, Option.map(galleryCard)));

import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";
import { siteHead } from "@masseater.dev/effect-ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Option, pipe } from "effect";

import { GALLERY_TITLE } from "#/pages/gallery/index.ts";
import { bundledPreview } from "#/pages/mosaic/index.ts";

/** @stability experimental */
export const rootHead: readonly HtmlHead.Entry[] = [
  ...siteHead({ name: GALLERY_TITLE, extra: [] }),
  Head.title(GALLERY_TITLE),
];

/** @stability experimental */
export const cover = pipe(
  Array.head(CHARACTERS),
  Option.flatMap(({ slug }) => bundledPreview(slug).card),
);

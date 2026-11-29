import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";
import { metaOf, siteHead } from "@masseater.dev/effect-ui";

import { TEXT } from "#/entities/ranking/index.ts";

const DESCRIPTION = "ボカロ曲のニコニコ動画と YouTube の再生数を並べて比べる";
const SEPARATOR = " | ";

/** @stability experimental */
export const rootHead: readonly HtmlHead.Entry[] = siteHead({
  name: TEXT.title,
  extra: metaOf({ description: DESCRIPTION }),
});

/** @stability experimental */
export const titleHead = (title: string): readonly HtmlHead.Entry[] => [
  Head.title(`${title}${SEPARATOR}${TEXT.title}`),
];

/** @stability experimental */
export const siteTitleHead: readonly HtmlHead.Entry[] = [Head.title(TEXT.title)];

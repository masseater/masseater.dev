import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";
import { siteHead } from "@masseater.dev/effect-ui";

import { SITE_TITLE } from "#/shared/config/index.ts";

const SEPARATOR = " | ";

/** @stability experimental */
export const rootHead: readonly HtmlHead.Entry[] = siteHead({ name: SITE_TITLE, extra: [] });

/** @stability experimental */
export const titleHead = (title: string): readonly HtmlHead.Entry[] => [
  Head.title(`${title}${SEPARATOR}${SITE_TITLE}`),
];

/** @stability experimental */
export const siteTitleHead: readonly HtmlHead.Entry[] = [Head.title(SITE_TITLE)];

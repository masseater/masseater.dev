import type { PageHead, Site, Visibility } from "@masseater.dev/plover";
import { Option } from "effect";

import { SEARCH_INDEX_ORIGIN, SITE_NAME, SITE_ORIGIN } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export { theme } from "./theme.ts";

/**
 * @hime5 med-db.site.site
 * @stability experimental
 */
export const SITE: Site = {
  name: SITE_NAME,
};

/** @stability experimental */
export const missingHead = (): PageHead => ({
  title: messages.text("missingTitle"),
  description: messages.text("missingDescription"),
});

/**
 * @hime5 med-db.site.visibility
 * @stability experimental
 */
export const VISIBILITY = {
  origin: SITE_ORIGIN,
  image: "/icon-512.png",
  indexed: Option.isSome(SEARCH_INDEX_ORIGIN),
  routes: [
    "/",
    "/people",
    "/people/:id",
    "/search",
    "/songs",
    "/songs/:id",
    "/videos",
    "/videos/:id",
  ],
} as const satisfies Visibility;

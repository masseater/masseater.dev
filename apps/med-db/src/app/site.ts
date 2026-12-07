import type { PageHead, Site, Visibility } from "@masseater.dev/plover";
import { Option } from "effect";

import { SEARCH_INDEX_ORIGIN, SITE_NAME, SITE_ORIGIN } from "#/shared/config/index.ts";

/** @stability experimental */
export const SITE: Site = {
  name: SITE_NAME,
  lang: "ja",
  themeColor: "#121524",
  colorScheme: "dark",
};

/** @stability experimental */
export const MISSING: PageHead = {
  title: "見つかりません",
  description: "このページは登録されていないか、削除されました。",
};

/** @stability experimental */
export const VISIBILITY: Visibility = {
  origin: SITE_ORIGIN,
  image: "/icon-512.png",
  indexed: Option.isSome(SEARCH_INDEX_ORIGIN),
};

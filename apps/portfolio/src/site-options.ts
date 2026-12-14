import type { PageHead, Site, Visibility } from "@masseater.dev/plover";
import { BACKDROP_STYLE_HASH } from "@r_masseater/react-ui/backdrop-palette";
import type { PageSources } from "@r_masseater/workers-otel/security-headers";
import { Array as Arr, pipe } from "effect";

import { AppRoute, site } from "#/config/index.ts";
import { categories, entries } from "#/entry/index.ts";
import { messages } from "#/messages.ts";
import { techniqueList } from "#/technique/index.ts";

/**
 * @hime5 portfolio.site-options.site
 * @stability experimental
 */
export const SITE: Site = {
  name: site.name,
  themeColor: "#ffffff",
  colorScheme: "light",
};

/**
 * @hime5 portfolio.site-options.visibility
 * @stability experimental
 */
export const VISIBILITY: Visibility = { origin: site.url, image: site.ogImage.path, indexed: true };

/** @stability experimental */
export const notFoundHead = (): PageHead => ({
  title: messages.text("notFoundTitle"),
  description: messages.text("notFoundDescription"),
});

/**
 * @hime5 portfolio.site-options.csp
 * @stability experimental
 */
export const CSP: PageSources = {
  style: [BACKDROP_STYLE_HASH, "https://fonts.googleapis.com"],
  font: ["https://fonts.gstatic.com"],
  image: ["https://i.ytimg.com", "https://upload.wikimedia.org", "https://thumb.wikimedia.org"],
  worker: ["blob:"],
};

/**
 * @hime5 portfolio.site-options.prerender
 * @stability experimental
 */
export const PRERENDER: readonly string[] = [
  AppRoute.print(AppRoute.Home()),
  AppRoute.print(AppRoute.Projects({ search: {} })),
  AppRoute.print(AppRoute.SeikinIndex()),
  ...pipe(
    techniqueList,
    Arr.map(({ slug }) => AppRoute.print(AppRoute.SeikinTechnique({ params: { slug } }))),
  ),
  ...pipe(
    categories,
    Arr.map((category) =>
      AppRoute.print(AppRoute.Collection({ params: { category }, search: {} })),
    ),
  ),
  ...pipe(
    entries,
    Arr.map(({ category, slug }) => AppRoute.print(AppRoute.Entry({ params: { category, slug } }))),
  ),
];

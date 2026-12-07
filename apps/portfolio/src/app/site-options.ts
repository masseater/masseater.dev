import type { PageHead, Site, Visibility } from "@masseater.dev/plover";
import type { PageSources } from "@r_masseater/masseater-utils/security-headers";
import { BACKDROP_STYLE_HASH } from "@r_masseater/masseater-utils/ui/backdrop-palette";
import { Array as Arr, pipe } from "effect";

import { categories, entries } from "#/entities/entry/index.ts";
import { techniqueList } from "#/entities/technique/index.ts";
import { AppRoute, site } from "#/shared/config/index.ts";

/** @stability experimental */
export const SITE: Site = {
  name: site.name,
  lang: "ja",
  themeColor: "#ffffff",
  colorScheme: "light",
};

/** @stability experimental */
export const VISIBILITY: Visibility = { origin: site.url, image: site.ogImage.path, indexed: true };

/** @stability experimental */
export const NOT_FOUND_HEAD: PageHead = {
  title: "Not Found",
  description: "このアドレスにはページがない。",
};

/** @stability experimental */
export const CSP: PageSources = {
  style: [BACKDROP_STYLE_HASH, "https://fonts.googleapis.com"],
  font: ["https://fonts.gstatic.com"],
  image: ["https://i.ytimg.com", "https://upload.wikimedia.org", "https://thumb.wikimedia.org"],
  worker: ["blob:"],
};

/** @stability experimental */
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

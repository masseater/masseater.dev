import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { internalSections, sectionPath, site } from "#/shared/config/index.ts";

const MODIFIED_TIME = /<meta property="article:modified_time" content="(?<date>[^"]+)"/u;

export type Page = Readonly<{
  path: string;
  sitemap?: Readonly<Record<string, unknown>> | undefined;
}>;

const sectionPaths = pipe(internalSections, Arr.map(sectionPath));

export const pages = [
  ...pipe(
    ["/", "/seikin-techniques/", ...sectionPaths],
    Arr.map((path) => ({ path })),
  ),
  ...pipe(
    [site.feedPath, site.robotsPath],
    Arr.map((path) => ({ path, sitemap: { exclude: true } })),
  ),
  ...pipe(
    site.externalPaths,
    Arr.map((path) => ({ path, prerender: { enabled: false } })),
  ),
];

const modifiedTime = (html: string): Option.Option<string> =>
  pipe(
    html,
    Str.match(MODIFIED_TIME),
    Option.flatMap(({ groups }) => Option.fromNullishOr(groups)),
    Option.flatMap((groups) => Rec.get(groups, "date")),
  );

export const withLastmod = ({
  page,
  html,
}: Readonly<{ page: Page; html: string }>): Page | undefined =>
  pipe(
    modifiedTime(html),
    Option.map((lastmod) => ({ ...page, sitemap: { ...page.sitemap, lastmod } })),
    Option.getOrUndefined,
  );

export const sitemap = { host: site.url, outputPath: site.sitemapFile } as const;

import { portfolio } from "#/describe-portfolio/index.ts";

/**
 * @hime5 cloudflare-account.path-site-pages.path-site
 * @stability experimental
 */
export type PathSite<Routes extends readonly `/${string}`[]> = Readonly<{
  basePath: `/${string}`;
  name: string;
  indexed: boolean;
  routes: Routes;
}>;

/**
 * @hime5 cloudflare-account.path-site-pages.path-site-pages
 * @stability experimental
 */
export type PathSitePages<Routes extends readonly `/${string}`[]> = Readonly<{
  site: Readonly<{ name: string }>;
  visibility: Readonly<{
    origin: `https://${string}`;
    image: `/${string}`;
    indexed: boolean;
    routes: Routes;
  }>;
  published: true;
}>;

/** @stability experimental */
export const pathSitePages = <const Routes extends readonly `/${string}`[]>({
  basePath,
  name,
  indexed,
  routes,
}: PathSite<Routes>): PathSitePages<Routes> => ({
  site: { name },
  visibility: { origin: portfolio.url, image: `${basePath}/og.png`, indexed, routes },
  published: true,
});

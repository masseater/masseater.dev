import { portfolio } from "#/describe-portfolio/index.ts";

/**
 * @hime5 cloudflare-account.path-site-pages.path-site
 * @stability experimental
 */
export type PathSite = Readonly<{ basePath: `/${string}`; name: string; indexed: boolean }>;

/**
 * @hime5 cloudflare-account.path-site-pages.path-site-pages
 * @stability experimental
 */
export type PathSitePages = Readonly<{
  site: Readonly<{ name: string }>;
  visibility: Readonly<{ origin: `https://${string}`; image: `/${string}`; indexed: boolean }>;
  published: true;
}>;

/** @stability experimental */
export const pathSitePages = ({ basePath, name, indexed }: PathSite): PathSitePages => ({
  site: { name },
  visibility: { origin: portfolio.url, image: `${basePath}/og.png`, indexed },
  published: true,
});

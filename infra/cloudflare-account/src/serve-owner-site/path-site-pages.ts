import { FailedPage } from "@masseater.dev/effect-ui";
import { portfolio } from "@r_masseater/react-ui/portfolio";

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
  site: Readonly<{ name: string; lang: "ja"; themeColor: "#ffffff"; colorScheme: "light" }>;
  error: typeof FailedPage;
  visibility: Readonly<{ origin: `https://${string}`; image: `/${string}`; indexed: boolean }>;
  published: true;
}>;

/** @stability experimental */
export const pathSitePages = ({ basePath, name, indexed }: PathSite): PathSitePages => ({
  site: { name, lang: "ja", themeColor: "#ffffff", colorScheme: "light" },
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${basePath}/og.png`, indexed },
  published: true,
});

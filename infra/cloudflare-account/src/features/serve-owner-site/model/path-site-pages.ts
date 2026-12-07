import { FailedPage } from "@masseater.dev/effect-ui";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

/** @stability experimental */
export type PathSite = Readonly<{ basePath: `/${string}`; name: string; indexed: boolean }>;

/** @stability experimental */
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

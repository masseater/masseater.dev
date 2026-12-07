import { FailedPage } from "@masseater.dev/effect-ui";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

export type PathSite = Readonly<{ basePath: `/${string}`; name: string; indexed: boolean }>;

export type PathSitePages = Readonly<{
  site: Readonly<{ name: string; lang: "ja"; themeColor: "#ffffff"; colorScheme: "light" }>;
  error: typeof FailedPage;
  visibility: Readonly<{ origin: `https://${string}`; image: `/${string}`; indexed: boolean }>;
  published: true;
}>;

export const pathSitePages = ({ basePath, name, indexed }: PathSite): PathSitePages => ({
  site: { name, lang: "ja", themeColor: "#ffffff", colorScheme: "light" },
  error: FailedPage,
  visibility: { origin: portfolio.url, image: `${basePath}/og.png`, indexed },
  published: true,
});

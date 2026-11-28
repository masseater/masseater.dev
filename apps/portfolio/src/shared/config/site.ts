import { portfolio } from "@masseater.dev/ui/portfolio";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";

const tracedOrigins = pipe(
  portfolio.traces.services,
  Rec.toEntries,
  Arr.flatMap(([section, service]) =>
    pipe(
      Rec.get(portfolio.externalSections, section),
      Option.map((url) => [new URL(url).origin, service] as const),
      Option.toArray,
    ),
  ),
  Rec.fromEntries,
);

export const site = {
  url: portfolio.url,
  name: portfolio.name,
  description:
    "masseater のポートフォリオ。作ったもの、ブログ、個人の百科事典もどきの Sloppedia を置いている。",
  locale: "ja",
  ogLocale: "ja_JP",
  ogImage: { path: "/og.png", width: 1200, height: 630, type: "image/png" },
  feedPath: "/feed.xml",
  starsApiPath: "/api/stars",
  tracesPath: portfolio.traces.path,
  telemetryService: portfolio.traces.services.portfolio,
  tracedOrigins,
  robotsPath: "/robots.txt",
  securityTxtPath: "/.well-known/security.txt",
  securityContact: "https://github.com/masseater/masseater.dev/security/advisories/new",
  sitemapFile: "sitemap.xml",
  externalPaths: ["/decision-bench/"],
  xHandle: `@${portfolio.xUser}`,
  links: portfolio.links,
} as const;

export const filePaths = [
  site.feedPath,
  site.robotsPath,
  site.securityTxtPath,
  `/${site.sitemapFile}`,
] as const;

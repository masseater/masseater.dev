import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";

export const BASE_PATH = "/sloppedia";

export const site = {
  url: `${portfolio.url}${BASE_PATH}`,
  displayHost: `${new URL(portfolio.url).host}${BASE_PATH}`,
  name: portfolio.sections.sloppedia,
  tagline: "趣味嗜好に偏った個人の百科事典もどき",
  description:
    "masseater の個人の百科事典もどき。AI が調べたことを、あとの調べものの足場になるように書いてある。",
  locale: "ja",
  repository: "https://github.com/masseater/masseater.dev",
  contentDirectory: "apps/sloppedia/content",
  homeLabel: portfolio.name,
  homeUrl: portfolio.url,
} as const;

export const ploverSite = {
  name: site.name,
  lang: site.locale,
  themeColor: "#ffffff",
  colorScheme: "light",
} as const;

export const visibility = {
  origin: portfolio.url,
  image: `${BASE_PATH}/og.png`,
  indexed: false,
} as const;

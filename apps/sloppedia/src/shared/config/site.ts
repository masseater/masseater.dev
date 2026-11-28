import { portfolio } from "@masseater.dev/ui/portfolio";

export const HOST = "sloppedia.masseater.dev";

export const site = {
  url: `https://${HOST}`,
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

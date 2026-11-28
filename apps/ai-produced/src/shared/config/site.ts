import { portfolio } from "@masseater.dev/ui/portfolio";

export const HOST = "ai-produced.masseater.dev";

export const site = {
  url: `https://${HOST}`,
  name: portfolio.sections["ai-produced"],
  description: "AI がコードだけで作った曲",
  homeLabel: portfolio.name,
  homeUrl: portfolio.url,
} as const;

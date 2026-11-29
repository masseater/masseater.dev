import { portfolio } from "@masseater.dev/ui/portfolio";

export const BASE_PATH = "/ai-produced";

export const site = {
  url: `${portfolio.url}${BASE_PATH}`,
  displayHost: `${new URL(portfolio.url).host}${BASE_PATH}`,
  name: portfolio.sections["ai-produced"],
  description: "AI がコードだけで作った曲",
  homeLabel: portfolio.name,
  homeUrl: portfolio.url,
} as const;

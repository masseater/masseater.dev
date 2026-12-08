import { portfolio } from "@r_masseater/react-ui/portfolio";

/** @hime5 ai-produced.site.base-path */
export const BASE_PATH = "/ai-produced";

/** @hime5 ai-produced.site.site */
export const site = {
  url: `${portfolio.url}${BASE_PATH}`,
  displayHost: `${new URL(portfolio.url).host}${BASE_PATH}`,
  name: portfolio.sections["ai-produced"],
  description: "AI がコードだけで作った曲",
  homeLabel: portfolio.name,
  homeUrl: portfolio.url,
} as const;

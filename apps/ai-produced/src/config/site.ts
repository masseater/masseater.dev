import { portfolio } from "@masseater.dev/cloudflare-account/portfolio";

/** @hime5 ai-produced.site.base-path */
export const BASE_PATH = "/ai-produced";

/** @hime5 ai-produced.site.site */
export const site = {
  url: `${portfolio.url}${BASE_PATH}`,
  displayHost: `${new URL(portfolio.url).host}${BASE_PATH}`,
  name: portfolio.sections["ai-produced"],
  homeLabel: portfolio.name,
  homeUrl: portfolio.url,
} as const;

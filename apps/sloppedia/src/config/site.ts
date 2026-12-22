import { portfolio } from "@r_masseater/cloudflare-site/portfolio";

/** @hime5 sloppedia.site.base-path */
export const BASE_PATH = "/sloppedia";

/** @hime5 sloppedia.site.site */
export const site = {
  url: `${portfolio().url}${BASE_PATH}`,
  displayHost: `${new URL(portfolio().url).host}${BASE_PATH}`,
  name: portfolio().sections.sloppedia,
  repository: "https://github.com/masseater/masseater.dev",
  contentDirectory: "apps/sloppedia/content",
  homeLabel: portfolio().name,
  homeUrl: portfolio().url,
} as const;

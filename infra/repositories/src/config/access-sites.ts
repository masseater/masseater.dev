/** @hime5 repositories.access-sites.oauth-sites */
export const OAUTH_SITE = {
  personal: "personal.masseater.dev",
  kikite: "kikite.masseater.dev",
  yohaku: "yohaku.masseater.dev",
  portal: "portal.masseater.dev",
  sundries: "sundries.masseater.dev",
  holon: "holon.masseater.dev",
  twilog: "twilog.masseater.dev",
  twilogR_masseater: "twilog/r_masseater",
  twilogU1_mas: "twilog/u1_mas",
} as const;

export const ACCESS_SITES = [
  OAUTH_SITE.personal,
  OAUTH_SITE.kikite,
  OAUTH_SITE.yohaku,
  OAUTH_SITE.portal,
  OAUTH_SITE.sundries,
  OAUTH_SITE.holon,
  OAUTH_SITE.twilog,
] as const;

/** @hime5 repositories.access-sites.access-team-origin */
export const ACCESS_TEAM_ORIGIN = "https://masseater.cloudflareaccess.com";

export type AccessSite = (typeof ACCESS_SITES)[number];

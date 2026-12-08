import { defineSloppedia, githubSource } from "@masseater.dev/sloppedia";

import { BASE_PATH, site } from "#/shared/config/index.ts";

/** @hime5 sloppedia.wiki.wiki */
export const wiki = defineSloppedia({
  name: site.name,
  tagline: site.tagline,
  basePath: BASE_PATH,
  home: { label: site.homeLabel, href: site.homeUrl },
  ...githubSource({ repository: site.repository, directory: site.contentDirectory }),
});

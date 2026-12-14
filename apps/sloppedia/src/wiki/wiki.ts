import { defineSloppedia, githubSource } from "@masseater.dev/sloppedia";

import { BASE_PATH, site } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/**
 * @hime5 sloppedia.wiki.wiki
 * @stability experimental
 */
export const wiki = defineSloppedia({
  name: site.name,
  tagline: () => messages.text("tagline"),
  basePath: BASE_PATH,
  home: { label: site.homeLabel, href: site.homeUrl },
  ...githubSource({ repository: site.repository, directory: site.contentDirectory }),
});

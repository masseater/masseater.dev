import { defineSloppedia, githubSource } from "@masseater.dev/sloppedia";

import { site } from "#/shared/config/index.ts";
import { SloppediaLink } from "#/shared/ui/index.ts";

export const wiki = defineSloppedia({
  name: site.name,
  tagline: site.tagline,
  basePath: "",
  home: { label: site.homeLabel, href: site.homeUrl },
  link: SloppediaLink,
  ...githubSource({ repository: site.repository, directory: site.contentDirectory }),
});

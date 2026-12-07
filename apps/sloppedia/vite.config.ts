import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { remarkWikiLink } from "./src/app/vite/remark-wiki-link.ts";
import { BASE_PATH, site } from "./src/shared/config/site.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: site.name, description: site.tagline, face: "serif" },
    plugins: [effectUiMarkdownPlugin([remarkWikiLink])],
  }),
  defineConfig({ plugins: [lapse()] }),
);

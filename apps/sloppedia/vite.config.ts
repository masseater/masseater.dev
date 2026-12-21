import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, site } from "./src/config/index.ts";
import { messages } from "./src/messages.ts";
import { remarkWikiLink } from "./src/vite/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: site.name, description: messages.text("tagline"), face: "serif" },
    plugins: [effectUiMarkdownPlugin([remarkWikiLink])],
  }),
  defineConfig({ plugins: [lapse()] }),
);

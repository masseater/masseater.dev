import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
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

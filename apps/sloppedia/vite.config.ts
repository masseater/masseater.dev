import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { effectUiMarkdownPlugin } from "@r_masseater/entry-markdown/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, site } from "./src/config/index.ts";
import { messages } from "./src/messages.ts";
import { theme } from "./src/theme.ts";
import { remarkWikiLink } from "./src/vite/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    name: site.name,
    indexed: false,
    routes: ["/", "/:slug", "/categories"],
    theme,
    card: { description: messages.text("tagline"), face: "serif" },
    plugins: [effectUiMarkdownPlugin([remarkWikiLink])],
  }),
  defineConfig({
    plugins: [lapse()],
  }),
);

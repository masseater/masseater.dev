import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { effectUiMarkdownPlugin } from "@r_masseater/entry-markdown/vite";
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
  defineConfig({
    msch: {
      devDependencies: {
        "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
          { use: ["instrumentation"] },
        "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
      },
    },
    build: { assetsInlineLimit: 0 },
    plugins: [lapse()],
  }),
);

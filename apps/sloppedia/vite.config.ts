import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { effectUiSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

import { remarkWikiLink } from "./src/app/vite/remark-wiki-link.ts";
import { BASE_PATH, site as siteConfig } from "./src/shared/config/site.ts";

const site = effectUiSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--noindex",
  basePath: BASE_PATH,
  entry: "/src/app/entry.server.ts",
  searchIndexOrigin: Option.none(),
});

export default mergeConfig(
  { ...site, test: { include: ["src/**/*.test.ts"] } },
  defineConfig({
    plugins: [
      effectUiMarkdownPlugin([remarkWikiLink]),
      siteOgImage({
        name: siteConfig.name,
        description: siteConfig.tagline,
        host: siteConfig.displayHost,
        paper: "#ffffff",
        ink: "#202122",
        subtle: "#54595d",
        face: "serif",
        ornament: "rule",
      }),
    ],
    run: { tasks: { verify: { command: [], dependsOn: ["build"] } } },
  }),
);

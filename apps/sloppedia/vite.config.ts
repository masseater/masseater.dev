import { markdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { startPrerenderedSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

import { remarkWikiLink } from "./src/app/vite/remark-wiki-link.ts";
import { BASE_PATH, site as siteConfig } from "./src/shared/config/index.ts";

const site = startPrerenderedSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--noindex",
  basePath: BASE_PATH,
  searchIndexOrigin: Option.none(),
});

export default mergeConfig(
  { ...site, test: { include: ["src/**/*.test.{ts,tsx}"] } },
  defineConfig({
    plugins: [
      markdownPlugin([remarkWikiLink]),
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

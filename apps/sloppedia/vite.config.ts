import { markdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { startHostSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

import { remarkWikiLink } from "./src/app/vite/remark-wiki-link.ts";
import { HOST, site as siteConfig } from "./src/shared/config/index.ts";

const site = startHostSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--noindex",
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
        host: HOST,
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

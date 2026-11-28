import { siteOgImage } from "@masseater.dev/og-card/vite";
import { startHostSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { fumx } from "@r_masseater/song-format/vite";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

import { HOST, site as siteConfig } from "./src/shared/config/index.ts";

const site = startHostSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--blob-workers",
  searchIndexOrigin: Option.none(),
});

export default mergeConfig(
  { ...site, test: { include: ["src/**/*.test.{ts,tsx}"] } },
  defineConfig({
    plugins: [
      fumx(),
      siteOgImage({
        name: siteConfig.name,
        description: siteConfig.description,
        host: HOST,
        paper: "#18181b",
        ink: "#fafafa",
        subtle: "#a1a1aa",
        face: "sans",
        ornament: "bars",
      }),
    ],
    worker: { format: "es", plugins: () => [fumx()] },
    run: { tasks: { verify: { command: [], dependsOn: ["build"] } } },
  }),
);

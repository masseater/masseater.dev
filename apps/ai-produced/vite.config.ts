import { siteOgImage } from "@masseater.dev/og-card/vite";
import { effectUiSiteConfig } from "@masseater.dev/start-site/vite";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { fumx } from "@r_masseater/song-format/vite";
import { Option } from "effect";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, site as siteConfig } from "./src/shared/config/site.ts";

const site = effectUiSiteConfig({
  locked: LOCKED.input,
  assetHeaderArgs: "--blob-workers",
  basePath: BASE_PATH,
  entry: "/src/app/entry.server.ts",
  searchIndexOrigin: Option.none(),
});

export default mergeConfig(
  { ...site, test: { include: ["src/**/*.test.ts"] } },
  defineConfig({
    msch: {
      fallow: {
        ignoreExports: [
          { file: "src/entities/song/model/catalog/*/work.ts", exports: ["work"] },
          { file: "src/entities/song/model/catalog/*/plugins/*.ts", exports: ["plugin"] },
        ],
      },
    },
    plugins: [
      fumx(),
      siteOgImage({
        name: siteConfig.name,
        description: siteConfig.description,
        host: siteConfig.displayHost,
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

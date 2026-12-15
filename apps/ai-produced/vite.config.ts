import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { fumx } from "@r_masseater/fumx/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, site } from "./src/config/index.ts";
import { messages } from "./src/messages.ts";
import { songJson } from "./src/vite/song-json.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: {
      name: site.name,
      description: messages.text("description"),
      face: "sans",
      paper: "#18181b",
      ink: "#fafafa",
      subtle: "#a1a1aa",
      ornament: "bars",
    },
    plugins: [songJson(), fumx()],
  }),
  defineConfig({
    msch: {
      fallow: {
        ignoreExports: [
          { file: "src/song/catalog/*/work.ts", exports: ["work"] },
          { file: "src/song/catalog/*/plugins/*.ts", exports: ["plugin"] },
        ],
      },
    },
    test: { pool: "threads" },
    plugins: [lapse()],
    worker: { format: "es", plugins: () => [songJson(), fumx()] },
  }),
);

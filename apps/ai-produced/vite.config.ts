import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { fumx } from "@r_masseater/fumx/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, site } from "./src/shared/config/site.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: {
      name: site.name,
      description: site.description,
      face: "sans",
      paper: "#18181b",
      ink: "#fafafa",
      subtle: "#a1a1aa",
      ornament: "bars",
    },
    plugins: [fumx()],
  }),
  defineConfig({
    msch: {
      fallow: {
        ignoreExports: [
          { file: "src/shared/song/model/catalog/*/work.ts", exports: ["work"] },
          { file: "src/shared/song/model/catalog/*/plugins/*.ts", exports: ["plugin"] },
        ],
      },
    },
    test: { pool: "threads" },
    plugins: [lapse()],
    worker: { format: "es", plugins: () => [fumx()] },
  }),
);

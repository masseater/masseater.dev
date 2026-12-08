import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH } from "./src/config/index.ts";
import { TEXT } from "./src/ranking/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: TEXT.title, description: TEXT.description, face: "sans" },
  }),
  defineConfig({
    run: {
      tasks: {
        "deploy:data": {
          command: "alchemy deploy alchemy.data.ts --stage data --yes",
          cache: false,
        },
      },
    },
    plugins: [lapse()],
  }),
);

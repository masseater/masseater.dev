import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { TEXT } from "./src/entities/ranking/model/labels.ts";
import { BASE_PATH } from "./src/shared/config/base-path.ts";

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
    test: { isolate: true },
    plugins: [lapse()],
  }),
);

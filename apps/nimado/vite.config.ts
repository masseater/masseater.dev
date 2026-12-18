import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH } from "./src/config/index.ts";
import { messages } from "./src/messages.ts";
import { TEXT } from "./src/ranking/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: TEXT.title, description: messages.text("description"), face: "sans" },
  }),
  defineConfig({
    run: {
      tasks: {
        "deploy:data": {
          command: "alchemy deploy alchemy.data.ts --stage data --yes",
          cache: false,
        },
        retire: {
          command:
            "alchemy destroy --stage production --yes --exclude WebSourceMaps && alchemy state rm -r nimado/production && alchemy destroy alchemy.data.ts --stage data --yes",
          cache: false,
        },
      },
    },
    plugins: [lapse()],
  }),
);

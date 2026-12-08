import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH } from "./src/config/index.ts";
import { GALLERY_DESCRIPTION, GALLERY_TITLE } from "./src/gallery/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: GALLERY_TITLE, description: GALLERY_DESCRIPTION, face: "sans" },
  }),
  defineConfig({
    run: {
      tasks: {
        live: { command: "node bin/live.ts", cache: false },
        "deploy:production": { command: [], dependsOn: ["live"] },
        "daily:after": { command: [], dependsOn: ["deploy:production"] },
        "deploy:mosaic-files": {
          command: "ALCHEMY_STAGE=$ITEM alchemy deploy alchemy.files.ts --yes",
          cache: false,
        },
      },
    },
    test: { pool: "threads" },
    plugins: [lapse()],
  }),
);

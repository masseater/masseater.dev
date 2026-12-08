import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { GALLERY_DESCRIPTION, GALLERY_TITLE } from "./src/features/gallery/model/title.ts";
import { BASE_PATH } from "./src/shared/config/site-base-path.ts";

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

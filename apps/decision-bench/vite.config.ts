import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, SITE_TITLE, messages } from "./src/config/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: {
      name: SITE_TITLE,
      description: messages.text("description"),
      face: "sans",
    },
  }),
  defineConfig({ test: { isolate: false }, plugins: [lapse()] }),
);

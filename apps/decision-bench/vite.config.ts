import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH } from "./src/shared/config/base-path.ts";
import { SITE_TITLE } from "./src/shared/config/site.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: {
      name: SITE_TITLE,
      description: "decision model が日本語のタスクをどれだけ正しく判定できるかのリーダーボード",
      face: "sans",
    },
  }),
  defineConfig({ test: { isolate: false }, plugins: [lapse()] }),
);

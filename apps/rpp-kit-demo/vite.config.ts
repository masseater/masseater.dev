import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { rpp } from "rpp-kit/vite";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, hero, siteName } from "./src/config/index.ts";
import { gzipTscWasm } from "./src/vite/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: siteName, description: hero.title, face: "sans" },
    plugins: [rpp(), gzipTscWasm()],
  }),
  defineConfig({
    msch: { fallow: { ignoreDependencies: ["@r_masseater/web-vitals-flow"] } },
    run: {
      tasks: {
        "deploy:production": { command: ["web-vitals-flow https://masseater.dev/rpp-kit/"] },
        verify: { command: [], dependsOn: ["typecheck"] },
        typecheck: "tsrs --runExternalCode",
      },
    },
    plugins: [lapse()],
  }),
);

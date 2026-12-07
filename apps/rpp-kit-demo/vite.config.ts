import { pathSiteConfig } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { rpp } from "rpp-kit/vite";
import { defineConfig, mergeConfig } from "vite-plus";

import { gzipTscWasm } from "./src/app/vite/gzip-tsc-wasm.ts";
import { BASE_PATH, hero, siteName } from "./src/shared/config/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: siteName, description: hero.title, face: "sans" },
    plugins: [rpp(), gzipTscWasm()],
    checks: (page) => [`web-vitals-flow ${page}`],
  }),
  defineConfig({
    run: {
      tasks: {
        verify: { command: [], dependsOn: ["typecheck"] },
        typecheck: "tsrs --runExternalCode",
      },
    },
    plugins: [lapse()],
  }),
);

import { pathSiteConfig } from "@r_masseater/cloudflare-site/path-site-config";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { rpp } from "rpp-kit/vite";
import { defineConfig, mergeConfig } from "vite-plus";

import { BASE_PATH, siteName } from "./src/config/index.ts";
import { messages } from "./src/messages.ts";
import { gzipTscWasm } from "./src/vite/index.ts";

export default mergeConfig(
  pathSiteConfig({
    basePath: BASE_PATH,
    card: { name: siteName, description: messages.text("heroTitle"), face: "sans" },
    plugins: [rpp(), gzipTscWasm()],
  }),
  defineConfig({
    msch: {
      fallow: { ignoreDependencies: ["@r_masseater/web-vitals-flow"] },
      devDependencies: {
        "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
          { use: ["instrumentation"] },
        "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
      },
    },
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

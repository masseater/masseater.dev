import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { externalizeInlineScripts } from "@masseater.dev/start-site/externalize-scripts";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { lapse } from "lapse";
import { rpp } from "rpp-kit/vite";
import { defineConfig } from "vite-plus";

import { gzipTscWasm } from "./src/app/vite/gzip-tsc-wasm.ts";

const PAGE = "https://masseater.dev/rpp-kit/";

const NAME = "rpp-kit";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": {
        command: [
          deployCheckedBy({
            stage: "production",
            checks: [servesPage({ url: PAGE, marker: NAME })],
          }).command,
          "web-vitals-flow https://masseater.dev/rpp-kit/",
        ],
        cache: false,
      },
      verify: { command: [], dependsOn: ["typecheck"] },
      typecheck: "tsrs --runExternalCode",
    },
  },
  preview: { host: "127.0.0.1" },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    lapse(),
    rpp(),
    tailwindcss(),
    tanstackStart({
      srcDirectory: "src/app",
      prerender: { enabled: true, crawlLinks: true, failOnError: true },
    }),
    viteReact(),
    externalizeInlineScripts("reject"),
    gzipTscWasm(),
  ],
});

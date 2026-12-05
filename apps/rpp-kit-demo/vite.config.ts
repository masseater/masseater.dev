import { plugin as effectUi } from "@effect/ui/html/HtmlServerVite";
import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import tailwindcss from "@tailwindcss/vite";
import { rpp } from "rpp-kit/vite";
import { defineConfig } from "vite-plus";

import { gzipTscWasm } from "./src/app/vite/gzip-tsc-wasm.ts";
import { BASE_PATH } from "./src/shared/config/base-path.ts";

const PAGE = `https://masseater.dev${BASE_PATH}/`;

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
  base: `${BASE_PATH}/`,
  environments: { client: { build: { outDir: "dist/client" } } },
  preview: { host: "127.0.0.1" },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    lapse(),
    rpp(),
    tailwindcss(),
    effectUi({ entry: "/src/app/entry.server.ts" }),
    gzipTscWasm(),
  ],
});

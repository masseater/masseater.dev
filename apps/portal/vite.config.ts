import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@r_masseater/cloudflare-site/run-tasks";
import { plover } from "@r_masseater/plover/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { SITE_HOST } from "./src/config/index.ts";

export default defineConfig(() => ({
  msch: {
    devDependencies: {
      "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
        { use: ["instrumentation"] },
      "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
    },
  },
  run: {
    tasks: {
      ...alchemyTasks(),
      "deploy:production": {
        ...deployCheckedBy({
          stage: "prod",
          checks: [rejectsUnauthenticated(`https://${SITE_HOST}/`)],
        }),
        dependsOn: [
          "watashi-mcp#deploy:production",
          "sundries#deploy:production",
          "holon-mcp#deploy:production",
          "@masseater.dev/mcp-portal#deploy:production",
        ],
      },
    },
  },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
  plugins: [lapse(), plover()],
}));

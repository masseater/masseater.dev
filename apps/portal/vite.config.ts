import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { plover } from "@masseater.dev/plover/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { SITE_HOST } from "./src/shared/config/index.ts";

export default defineConfig(() => ({
  run: {
    tasks: {
      ...alchemyTasks,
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

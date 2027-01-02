import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@r_masseater/cloudflare-site/run-tasks";
import { plover } from "@r_masseater/plover/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { SITE_HOST, SITE_NAME } from "./src/config/index.ts";
import { theme } from "./src/theme.ts";

export default defineConfig(() => ({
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
          "@masseater.dev/mcp-portal#deploy:production",
        ],
      },
    },
  },
  test: { isolate: false, include: ["src/**/*.test.ts"] },
  plugins: [
    lapse(),
    plover({
      name: SITE_NAME,
      theme,
      visibility: "owner",
      optOut: { login: "Cloudflare Access signs the owner in" },
    }),
  ],
}));

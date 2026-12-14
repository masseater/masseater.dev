import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { CACHE_HOST } from "./src/app-name.ts";

/** @hime5 task-cache.vite.config.probe-namespace */
const PROBE_NAMESPACE = "probe";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      ...d1Tasks,
      "deploy:production": deployCheckedBy({
        stage: "prod",
        checks: [rejectsUnauthenticated(`https://${CACHE_HOST}/projects/${PROBE_NAMESPACE}/store`)],
      }),
    },
  },
  plugins: [lapse()],
  test: {
    include: ["**/*.test.ts"],
    setupFiles: ["./src/vitest.setup.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});

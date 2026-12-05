import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { plover } from "@masseater.dev/plover/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL } from "./src/shared/config/index.ts";

export default defineConfig(() => ({
  msch: {
    lint: {
      overrides: [
        {
          files: ["src/**/*.{ts,tsx}"],
          excludeFiles: [
            "src/**/*-writer.server.ts",
            "src/entities/ledger/**",
            "src/features/{categorize,import-statements,report}/**",
          ],
          rules: { "msch-lint/db-writes-in-writers": "error" },
        },
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "prod",
        checks: [rejectsUnauthenticated(MCP_URL)],
      }),
      verify: { command: [], dependsOn: ["auth:check"] },
      ...d1Tasks,
      "auth:generate":
        "auth generate --config auth.config.ts --output src/shared/auth/generated/auth.table.ts --yes",
      "auth:check":
        "auth generate --config auth.config.ts --output node_modules/.cache/auth.table.ts --yes && diff -u src/shared/auth/generated/auth.table.ts node_modules/.cache/auth.table.ts",
    },
  },
  test: {
    isolate: true,
    include: ["src/**/*.test.{ts,tsx}"],
    server: { deps: { external: ["miniflare", "workerd"] } },
    testTimeout: 30_000,
  },
  plugins: [lapse(), plover()],
}));

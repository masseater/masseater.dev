import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@r_masseater/cloudflare-site/run-tasks";
import { plover } from "@r_masseater/plover/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL, SITE_NAME } from "./src/config/index.ts";
import { theme } from "./src/theme.ts";

export default defineConfig(() => ({
  msch: {
    lint: {
      overrides: [
        {
          files: ["src/**/*.{ts,tsx}"],
          excludeFiles: [
            "src/**/*-writer.server.ts",
            "src/ledger/**",
            "src/{categorize,import-statements,report}/**",
          ],
          rules: { "msch-lint/db-writes-in-writers": "error" },
        },
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks(),
      "deploy:production": deployCheckedBy({
        stage: "prod",
        checks: [rejectsUnauthenticated(MCP_URL)],
      }),
      ...d1Tasks(),
    },
  },
  test: {
    isolate: false,
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/vitest.setup.ts"],
    testTimeout: 30_000,
  },
  plugins: [
    lapse(),
    plover({
      name: SITE_NAME,
      theme,
      visibility: "owner",
      sampling: { browser: 0.1 },
      optOut: { login: "Cloudflare Access signs the owner in" },
    }),
  ],
}));

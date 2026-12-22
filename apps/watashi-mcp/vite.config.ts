import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@r_masseater/cloudflare-site/run-tasks";
import { plover } from "@r_masseater/plover/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL } from "./src/config/index.ts";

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
    devDependencies: {
      "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
        { use: ["instrumentation"] },
      "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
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
    server: { deps: { external: ["miniflare", "workerd"] } },
    testTimeout: 30_000,
  },
  plugins: [lapse(), plover({ browserSampleRate: 0.1 })],
}));

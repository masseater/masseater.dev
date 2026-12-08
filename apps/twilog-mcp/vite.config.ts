import { ownerSiteRun, rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL } from "./src/shared/config/index.ts";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(MCP_URL)]),
  plugins: [lapse()],
  test: { include: ["src/**/*.test.ts"] },
});

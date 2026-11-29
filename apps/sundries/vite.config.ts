import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";

import { MCP_URL } from "./src/shared/config/index.ts";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(MCP_URL)]),
  plugins: [lapse()],
  test: { isolate: true, include: ["src/**/*.test.ts"] },
});

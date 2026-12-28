import { ownerSiteRun, rejectsUnauthenticated } from "@r_masseater/cloudflare-site/run-tasks";
import { defineConfig } from "vite-plus";

import { SITE_HOST } from "./src/config/index.ts";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(`https://${SITE_HOST}/mcp`)]),
});

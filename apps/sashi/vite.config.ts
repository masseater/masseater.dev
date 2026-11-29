import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { servesPage } from "@masseater.dev/cloudflare-account/run-tasks";
import { defineConfig } from "vite-plus";

import { HOST } from "./src/shared/config/index.ts";

export default defineConfig({
  run: ownerSiteRun([servesPage({ url: `https://${HOST}/`, marker: "<title>Sashi</title>" })]),
});

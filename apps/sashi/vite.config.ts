import { ownerSiteRun, servesPage } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

import { PAGE_URL } from "./src/shared/config/index.ts";

export default defineConfig({
  run: ownerSiteRun([servesPage({ url: PAGE_URL, marker: "<title>Sashi</title>" })]),
  plugins: [lapse()],
});

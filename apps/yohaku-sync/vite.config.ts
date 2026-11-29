import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { DOCUMENTS_PATH, SYNC_HOST } from "@masseater.dev/yohaku-protocol/sync";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(`https://${SYNC_HOST}${DOCUMENTS_PATH}`)]),
  plugins: [lapse()],
  test: {
    include: ["**/*.test.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});

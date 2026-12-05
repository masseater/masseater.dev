import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { DOCUMENTS_PATH, SYNC_HOST } from "@r_masseater/masseater-utils/yohaku-protocol/sync";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(`https://${SYNC_HOST}${DOCUMENTS_PATH}`)]),
  plugins: [lapse()],
  test: {
    include: ["**/*.test.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});

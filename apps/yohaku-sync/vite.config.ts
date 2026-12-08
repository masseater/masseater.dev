import { ownerSiteRun, rejectsUnauthenticated } from "@masseater.dev/cloudflare-account/run-tasks";
import { DOCUMENTS_PATH, SYNC_HOST } from "@r_masseater/masseater-utils/yohaku-protocol/sync";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: ownerSiteRun([rejectsUnauthenticated(`https://${SYNC_HOST}${DOCUMENTS_PATH}`)]),
  plugins: [lapse()],
  test: {
    isolate: false,
    include: ["**/*.test.ts"],
    server: { deps: { inline: ["@effect/vitest"] } },
  },
});

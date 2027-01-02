import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  presets: {
    oracles: true,
  },
  plugins: [lapse()],
  run: {
    tasks: {
      daily: {
        command:
          "CLOUDFLARE_GOVERNOR_STATE_FILE=.persist/cloudflare-governor.json node bin/cloudflare-governor.ts",
        cache: false,
      },
      "daily:persist": { command: [], cache: false },
      verify: { command: [], dependsOn: ["worker-sampling"] },
      "worker-sampling": { command: "node bin/check-worker-sampling.ts", cache: false },
    },
  },
});

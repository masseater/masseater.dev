import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      daily: {
        command: `GH_TOKEN="\${GITHUB_APP_TOKEN:-$GH_TOKEN}" node bin/upstream-check.ts`,
        cache: false,
      },
    },
  },
  plugins: [lapse()],
});

import { browserTest } from "@r_masseater/masseater-utils/browser-test/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { defineConfig } from "vite-plus";

import { VIEW_SIZE } from "./src/features/compare-upstream/model/view-size.ts";
import { UPSTREAM_CACHE, serveUpstream } from "./src/features/serve-upstream/index.ts";

export default defineConfig({
  ...browserTest({ width: VIEW_SIZE, height: VIEW_SIZE }),
  plugins: [lapse(), serveUpstream(UPSTREAM_CACHE)],
  optimizeDeps: { include: ["@mediapipe/tasks-vision", "twgl.js"] },
  run: {
    tasks: {
      test: { command: "vp test run", cache: LOCKED },
    },
  },
});

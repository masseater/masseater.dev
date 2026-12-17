import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { browserTest } from "@r_masseater/react-ui/browser-test/vite";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { VIEW_SIZE } from "./src/compare-upstream/index.ts";
import { UPSTREAM_CACHE, serveUpstream } from "./src/serve-upstream/index.ts";

export default defineConfig({
  ...browserTest({ width: VIEW_SIZE, height: VIEW_SIZE }),
  msch: {
    fallow: {
      dynamicallyLoaded: [
        "src/serve-upstream/harness-init.ts",
        "src/compare-upstream/port-page.ts",
      ],
    },
  },
  plugins: [lapse(), serveUpstream(UPSTREAM_CACHE)],
  optimizeDeps: { include: ["@mediapipe/tasks-vision", "@r_masseater/quinvaro", "twgl.js"] },
  run: {
    tasks: {
      test: { command: "vp test run", cache: LOCKED },
    },
  },
});

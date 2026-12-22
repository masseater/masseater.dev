import { lockedCache } from "@r_masseater/msch/locked-inputs";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    publish: { installSize: "0 B" },
  },
  pack: {
    entry: { main: "src/main.ts" },
    sourcemap: true,
    platform: "node",
    deps: { alwaysBundle: [/./u], neverBundle: [/^vite-plus(?:\/|$)/u], onlyBundle: false },
    publint: { strict: true },
  },
  plugins: [lapse()],
  test: {
    isolate: false,
    pool: "threads",
    testTimeout: 60_000,
  },
  run: {
    tasks: {
      test: {
        command: "vp test run",
        dependsOn: [{ task: "native", from: "dependencies" }],
        cache: lockedCache(),
      },
      build: { command: "vp pack", cache: lockedCache() },
    },
  },
});

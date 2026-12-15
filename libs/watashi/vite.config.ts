import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    publish: { installSize: "120 MB" },
  },
  pack: {
    entry: { main: "src/main.ts" },
    platform: "node",
    deps: { alwaysBundle: [/./u], onlyBundle: false },
    publint: { strict: true },
  },
  plugins: [lapse()],
  test: {
    include: ["src/**/*.test.ts"],
    isolate: false,
    pool: "threads",
    testTimeout: 60_000,
  },
  run: {
    tasks: {
      test: {
        command: "vp test run",
        dependsOn: [{ task: "native", from: "dependencies" }],
        cache: LOCKED,
      },
      build: { command: "vp pack", cache: LOCKED },
    },
  },
});

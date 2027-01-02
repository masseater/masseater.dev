import { library } from "@r_masseater/msch/library";
import { lockedCache } from "@r_masseater/msch/locked-inputs";
import { lapse, withOtelEnv } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig(
  withOtelEnv({
    presets: {
      "published-library": { installSize: "190 MB" },
    },
    pack: await library({ directory: import.meta.dirname }),
    run: {
      tasks: {
        test: { command: "vp test run", cache: lockedCache() },
        build: { command: "vp pack", cache: lockedCache() },
      },
    },
    plugins: [lapse()],
    test: { environment: "happy-dom", include: ["src/**/*.test.ts"] },
  }),
);

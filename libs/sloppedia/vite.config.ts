import { OTEL_ENV, lapse } from "@r_masseater/masseater-utils/lapse";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      test: { command: "vp test run", cache: { ...LOCKED, untrackedEnv: OTEL_ENV } },
    },
  },
  plugins: [lapse()],
  test: { environment: "happy-dom" },
});

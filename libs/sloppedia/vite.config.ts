import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { OTEL_ENV, lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    devDependencies: {
      "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
        { use: ["instrumentation"] },
      "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
    },
  },
  run: {
    tasks: {
      test: { command: "vp test run", cache: { ...LOCKED, untrackedEnv: OTEL_ENV } },
    },
  },
  plugins: [lapse()],
  test: { environment: "happy-dom" },
});

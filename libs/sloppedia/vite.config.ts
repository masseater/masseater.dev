import { library } from "@r_masseater/msch/library";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { OTEL_ENV, lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  msch: {
    publish: { installSize: "190 MB" },
    devDependencies: {
      "The optional peers of @r_masseater/plover are installed here so that the Vite build and the tests resolve the same plover instance":
        { use: ["instrumentation"] },
      "plover tests run each built Worker in Miniflare": { dependencies: ["miniflare"] },
    },
  },
  pack: await library({ directory: import.meta.dirname }),
  run: {
    tasks: {
      test: { command: "vp test run", cache: { ...LOCKED, untrackedEnv: OTEL_ENV } },
      build: { command: "vp pack", cache: LOCKED },
    },
  },
  plugins: [lapse()],
  test: { environment: "happy-dom", include: ["src/**/*.test.ts"] },
});

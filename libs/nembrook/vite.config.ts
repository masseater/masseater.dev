import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  base: "./",
  build: {
    modulePreload: false,
    rollupOptions: { output: { entryFileNames: "app.js" } },
  },
  test: { environment: "happy-dom", isolate: false, setupFiles: ["./src/vitest.setup.ts"] },
  plugins: [lapse()],
});

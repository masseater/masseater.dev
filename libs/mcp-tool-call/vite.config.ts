import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [lapse()],
  test: { isolate: false, include: ["src/**/*.test.ts"] },
});

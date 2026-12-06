import { browserTest } from "@r_masseater/masseater-utils/browser-test/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  ...browserTest({ width: 1180, height: 1400 }),
  plugins: [lapse(), tailwindcss()],
});

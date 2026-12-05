import { browserTest } from "@r_masseater/masseater-utils/browser-test/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  ...browserTest({ width: 800, height: 900 }),
  plugins: [tailwindcss()],
});

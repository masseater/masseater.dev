import { browserTest } from "@r_masseater/masseater-utils/browser-test/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  ...browserTest({ width: 1000, height: 720 }),
});

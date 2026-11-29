import { browserTest } from "@masseater.dev/browser-test/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({
  ...browserTest({ width: 1000, height: 720 }),
});

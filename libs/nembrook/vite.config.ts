import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  base: "./",
  build: {
    modulePreload: false,
    rollupOptions: { output: { entryFileNames: "app.js" } },
  },
  test: { environment: "happy-dom" },
  plugins: [lapse()],
});

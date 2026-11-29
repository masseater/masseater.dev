import { defineConfig } from "vite-plus";

export default defineConfig({
  base: "./",
  build: {
    modulePreload: false,
    rollupOptions: { output: { entryFileNames: "app.js" } },
  },
  test: { environment: "happy-dom" },
});

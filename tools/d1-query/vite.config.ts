import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "d1-query": { command: "node bin/d1-query.ts", cache: false },
    },
  },
});

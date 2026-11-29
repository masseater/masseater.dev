import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "retire-worker": { command: "node bin/retire-worker.ts", cache: false },
    },
  },
});

import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "comment-tracklists": { command: "node bin/comment-tracklists.ts", cache: false },
    },
  },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [lapse()],
});

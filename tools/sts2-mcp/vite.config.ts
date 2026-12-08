import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      start: { command: "node bin/sts2-mcp.ts", cache: false },
    },
  },
  plugins: [lapse()],
});

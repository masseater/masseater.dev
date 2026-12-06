import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      exposure: { command: "node bin/exposure-check.ts", cache: false },
    },
  },
  plugins: [lapse()],
});

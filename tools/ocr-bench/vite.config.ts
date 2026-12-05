import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "invoice:render": "node bin/invoice-render.ts",
      "invoice:measure": { command: "node bin/invoice-measure.ts", cache: false },
      "invoice:rescore": "node bin/invoice-rescore.ts",
      "ja:prepare": "node bin/ja-prepare.ts",
      "ja:render": "node bin/ja-render.ts",
      "ja:measure": { command: "node bin/ja-measure.ts", cache: false },
      "ja:rescore": "node bin/ja-rescore.ts",
    },
  },
  plugins: [lapse()],
  test: {
    include: ["src/**/*.test.ts"],
  },
});

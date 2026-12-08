import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

/** @hime5 nimado-collect.vite.config.state */
const STATE = "--state .persist";

export default defineConfig({
  run: {
    tasks: {
      daily: { command: "vp run collect && vp run release", cache: false },
      collect: {
        command: `node bin/nimado-collect.ts daily ${STATE} --out ../../apps/nimado/published`,
        cache: false,
      },
      release: {
        command: "node bin/nimado-collect.ts prune",
        dependsOn: ["nimado#deploy:data"],
        cache: false,
      },
      "daily:persist": { command: [], cache: false },
      "daily:finally": { command: `node bin/nimado-collect.ts save ${STATE}`, cache: false },
    },
  },
  test: { isolate: false },
  plugins: [lapse()],
});

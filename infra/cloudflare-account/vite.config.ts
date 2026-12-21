import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "deploy:bootstrap": {
        command: "alchemy deploy --stage prod --yes",
        cache: false,
      },
      "deploy:spend": {
        command: "alchemy deploy --config alchemy.spend.ts --stage prod --yes",
        cache: false,
      },
      "deploy:zone": {
        command:
          "vp run deploy:spend && alchemy deploy --config alchemy.zone.ts --stage prod --yes",
        cache: false,
      },
    },
  },
  plugins: [lapse()],
});

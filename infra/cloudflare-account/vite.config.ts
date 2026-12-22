import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      "alchemy-state-ls": {
        command: `alchemy state ls --no-input --recursive "\${STATE_PATH:?STATE_PATH is required}"`,
        cache: false,
      },
      "alchemy-state-rm": {
        command: `alchemy state rm --no-input --recursive "\${STATE_PATH:?STATE_PATH is required}"`,
        cache: false,
      },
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

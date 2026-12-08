import { cargoInputs } from "@r_masseater/msch/cargo-inputs";
import { defineConfig } from "vite-plus";

/** @hime5 mosaic.vite.config.cache */
const cache = {
  input: [
    ...(await cargoInputs({ directory: import.meta.dirname })),
    {
      pattern: "libs/mosaic/src/character/characters.json",
      base: "workspace" as const,
    },
  ],
  output: [],
};

export default defineConfig({
  run: {
    tasks: {
      "daily:items": { command: "node bin/items.ts", cache: false },
      character: {
        command: ["cargo build --release --locked -p mosaic", "node bin/character.ts"],
        cache: false,
      },
      daily: { command: [], dependsOn: ["character"] },
      "daily:persist": { command: [], cache: false },
      "daily:deploy": { command: [], dependsOn: ["mosaic#deploy:mosaic-files"] },
      "cargo-test": {
        command: "cargo test -p mosaic",
        cache,
      },
    },
  },
});

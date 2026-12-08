import {
  alchemyTasks,
  deployCheckedBy,
  rejectsUnauthenticated,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { String as Str } from "effect";
import { defineConfig } from "vite-plus";

import { BASE_PATH, ZONE } from "./src/shared/config/index.ts";

/** @hime5 three-twelve.vite.config.native */
const NATIVE = "@snazzah/davey";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "prod",
        checks: [rejectsUnauthenticated(`https://${ZONE}${BASE_PATH}/play`)],
      }),
    },
  },
  pack: {
    entry: { player: "src/app/player/main.ts" },
    outDir: "dist/player",
    platform: "node",
    format: "esm",
    fixedExtension: true,
    dts: false,
    deps: {
      neverBundle: [NATIVE],
      alwaysBundle: (id) => !Str.startsWith(NATIVE)(id),
    },
    copy: [{ from: "src/app/player/Containerfile", to: "dist/player" }],
  },
  plugins: [lapse()],
  test: { include: ["**/*.test.ts"] },
});

import { alchemyTasks } from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { String as Str } from "effect";
import { defineConfig } from "vite-plus";

/** @hime5 three-twelve.vite.config.native */
const NATIVE = "@snazzah/davey";

export default defineConfig({
  run: {
    tasks: {
      ...alchemyTasks,
      retire: {
        command:
          "DOCKER_BIN=podman alchemy state rm masseater-dev-three-twelve/prod/AudioJapan && DOCKER_BIN=podman alchemy destroy --stage prod --yes",
        cache: false,
      },
    },
  },
  pack: {
    entry: { player: "src/player/main.ts" },
    outDir: "dist/player",
    platform: "node",
    format: "esm",
    fixedExtension: true,
    dts: false,
    deps: {
      neverBundle: [NATIVE],
      alwaysBundle: (id) => !Str.startsWith(NATIVE)(id),
    },
    copy: [{ from: "src/player/Containerfile", to: "dist/player" }],
  },
  plugins: [lapse()],
  test: { include: ["**/*.test.ts"] },
});

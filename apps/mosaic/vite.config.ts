import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";

import { mosaicPlugins } from "./src/app/vite/vite-plugins.ts";
import { BASE_PATH } from "./src/shared/config/site-base-path.ts";
import { SITE_ORIGIN } from "./src/shared/config/site.ts";

const TITLE = "サムネイルのモザイクアート";

export default defineConfig({
  msch: {
    lint: {
      overrides: [
        {
          files: ["src/entities/mosaic/lib/gpu-device.ts"],
          rules: {
            "baseline-js/use-baseline": [
              "error",
              {
                available: "widely",
                includeWebApis: { preset: "auto" },
                includeJsBuiltins: { preset: "auto" },
                ignoreFeatures: ["webgpu"],
              },
            ],
          },
        },
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      build: {
        command: "vp build && node bin/write-asset-headers.ts",
        cache: LOCKED,
      },
      "deploy:production": {
        command: [
          "node bin/live.ts",
          deployCheckedBy({
            stage: "production",
            checks: [servesPage({ url: `${SITE_ORIGIN}${BASE_PATH}/`, marker: TITLE })],
          }).command,
        ],
        cache: false,
      },
      "daily:after": { command: [], dependsOn: ["deploy:production"] },
      "deploy:mosaic-files": {
        command: "ALCHEMY_STAGE=$ITEM alchemy deploy alchemy.files.ts --yes",
        cache: false,
      },
    },
  },
  base: `${BASE_PATH}/`,
  build: { copyPublicDir: false },
  preview: { host: "127.0.0.1" },
  test: { include: ["src/**/*.test.{ts,tsx}", "bin/lib/*.test.ts"] },
  plugins: [lapse(), ...mosaicPlugins()],
});

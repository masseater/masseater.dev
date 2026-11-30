import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { portfolio } from "@masseater.dev/ui/portfolio";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { Option } from "effect";
import { lapse } from "lapse";
import { defineConfig } from "vite-plus";

import { portfolioPlugins } from "./src/app/vite/plugins.ts";

const OG_TITLE = 'property="og:title"';

export default defineConfig({
  msch: {
    devDependencies: {
      "alchemy は Worker を Vite を通さずに束ねるので、同じ束ね方の Worker が起動することを Miniflare で確かめる":
        { dependencies: ["miniflare"] },
    },
    lint: {
      overrides: [
        { files: ["src/**/*.{ts,tsx}"], use: ["decision"] },
        {
          files: ["src/features/dance-stage/lib/gpu-setup.ts"],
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
        {
          files: ["src/**/*.server.ts"],
          excludeFiles: ["**/*.test.ts"],
          use: ["traced"],
        },
      ],
    },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      "alchemy-state-rm": { command: 'alchemy state rm --no-input "$STATE_PATH"', cache: false },
      "deploy:bootstrap": {
        command: "ALCHEMY_STAGE=prod alchemy deploy --yes",
        cache: false,
        dependsOn: ["labs#deploy:bootstrap"],
      },
      "deploy:production": deployCheckedBy({
        stage: "prod",
        config: Option.some("alchemy.traces.ts"),
        checks: [
          servesPage({ url: `${portfolio.url}/`, marker: OG_TITLE }),
          "WORKERS_TRACES_SINK=masseater-dev-trace-sink workers-traces --request https://masseater.dev/ --expect GET --wait 300",
        ],
      }),
      "deploy:zone": {
        command: "alchemy deploy --config alchemy.zone.ts --stage prod --yes",
        cache: false,
      },
      build: {
        command:
          "vp build && mv dist/client/feed.xml.html dist/client/feed.xml && mv dist/client/robots.txt.html dist/client/robots.txt && write-sitemap --origin https://masseater.dev && intent-book node_modules/@r_masseater/* ../../node_modules/@r_masseater/* ../../libs/plover --out dist/package-docs --no-landing && rm dist/package-docs/.intent-book && cp -R dist/package-docs/. dist/client/ && rm -r dist/package-docs && sequoia inject",
        cache: LOCKED,
      },
      ...d1Tasks,
      "standard-site": {
        command: "vpx bin/standard-site.ts && vpx bin/standard-site-paths.ts && sequoia publish",
        cache: false,
      },
      "technique-examples": { command: "vpx bin/technique-examples.ts", cache: false },
    },
  },
  build: { assetsInlineLimit: 0 },
  environments: { client: { build: { outDir: "dist/client" } } },
  preview: { host: "127.0.0.1" },
  test: { include: ["src/**/*.test.{ts,tsx}"] },
  plugins: [lapse(), ...portfolioPlugins()],
});

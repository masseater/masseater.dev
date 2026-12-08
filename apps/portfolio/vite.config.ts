import {
  alchemyTasks,
  d1Tasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { portfolio } from "@r_masseater/react-ui/portfolio";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { Option } from "effect";
import { defineConfig } from "vite-plus";

import { portfolioPlugins } from "./src/app/vite/plugins.ts";

/** @hime5 portfolio.vite.config.og-title */
const OG_TITLE = 'property="og:title"';

export default defineConfig({
  msch: {
    fallow: { ignoreDependencies: ["@r_masseater/workers-tracing", "@r_masseater/intent-book"] },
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
          "WORKERS_TRACES_SINK=masseater-dev-trace-sink workers-traces --request https://masseater.dev/_speculation-rules --expect GET --wait 300",
        ],
      }),
      "deploy:zone": {
        command: "alchemy deploy --config alchemy.zone.ts --stage prod --yes",
        cache: false,
      },
      build: {
        command: "vp build",
        cache: LOCKED,
      },
      ...d1Tasks,
      "standard-site": {
        command: "vpx bin/standard-site.ts && vpx bin/standard-site-paths.ts && sequoia publish",
        cache: false,
      },
      "technique-examples": { command: "vpx bin/technique-examples.ts", cache: false },
      "image-sizes": { command: "vpx bin/image-sizes.ts", cache: false },
    },
  },
  build: { assetsInlineLimit: 0 },
  preview: { host: "127.0.0.1" },
  test: { isolate: false, include: ["src/**/*.test.{ts,tsx}"] },
  plugins: [lapse(), ...portfolioPlugins()],
});

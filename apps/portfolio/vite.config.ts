import { portfolio } from "@masseater.dev/cloudflare-account/portfolio";
import {
  alchemyTasks,
  checkedBy,
  d1Tasks,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { LOCKED } from "@r_masseater/msch/locked-inputs";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { portfolioPlugins } from "./src/vite/index.ts";

/** @hime5 portfolio.vite.config.og-title */
const OG_TITLE = 'property="og:title"';

export default defineConfig({
  msch: {
    fallow: { ignoreDependencies: ["@r_masseater/workers-tracing", "@r_masseater/intent-book"] },
  },
  run: {
    tasks: {
      ...alchemyTasks,
      "alchemy-state-rm": {
        command:
          'alchemy state rm --config "${STATE_CONFIG:-alchemy.run.ts}" --no-input "$STATE_PATH"',
        cache: false,
      },
      "deploy:bootstrap": {
        command: "ALCHEMY_STAGE=prod alchemy deploy --yes",
        cache: false,
        dependsOn: ["labs#deploy:bootstrap"],
      },
      "deploy:production": checkedBy([
        servesPage({ url: `${portfolio.url}/`, marker: OG_TITLE }),
        'workers-traces --request https://masseater.dev/_speculation-rules --expect "GET /_speculation-rules" --wait 300',
      ]),
      "deploy:spend": {
        command: "alchemy deploy --config alchemy.spend.ts --stage prod --yes",
        cache: false,
      },
      "deploy:zone": {
        command:
          "vp run deploy:spend && alchemy deploy --config alchemy.zone.ts --stage prod --yes",
        cache: false,
      },
      build: {
        command: "vp build",
        cache: LOCKED,
      },
      ...d1Tasks,
      "standard-site": {
        command: "node bin/standard-site.ts && node bin/standard-site-paths.ts && sequoia publish",
        cache: false,
      },
      "technique-examples": { command: "node bin/technique-examples.ts", cache: false },
      "image-sizes": { command: "node bin/image-sizes.ts", cache: false },
    },
  },
  build: { assetsInlineLimit: 0 },
  preview: { host: "127.0.0.1" },
  test: { isolate: false, include: ["src/**/*.test.{ts,tsx}"] },
  plugins: [lapse(), ...portfolioPlugins()],
});

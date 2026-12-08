import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { lapse } from "@r_masseater/workers-otel/lapse";
import { defineConfig } from "vite-plus";

import { PAGE_URL } from "./src/shared/config/index.ts";

/** @hime5 holons.vite.config.page */
const PAGE = PAGE_URL;

/** @hime5 holons.vite.config.title */
const TITLE = "1 人のためのホロン";

/** @hime5 holons.vite.config.zoom */
const zoom = `node bin/measure-zoom.ts ${PAGE}`;

/** @hime5 holons.vite.config.web-vitals */
const webVitals = `web-vitals-flow ${PAGE} --report-dir report/web-vitals || echo "holons misses the Web Vitals passing score; see report/web-vitals" >&2`;

export default defineConfig({
  msch: { fallow: { ignoreDependencies: ["@r_masseater/web-vitals-flow"] } },
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": {
        command: [
          deployCheckedBy({
            stage: "prod",
            checks: [servesPage({ url: PAGE, marker: TITLE })],
          }).command,
          zoom,
          webVitals,
        ],
        cache: false,
      },
    },
  },
  plugins: [lapse()],
});

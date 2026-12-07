import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { plover } from "@masseater.dev/plover/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import { defineConfig } from "vite-plus";

import { BASE_PATH } from "./src/shared/config/base-path.ts";
import { COPY } from "./src/shared/config/copy.ts";

const SITE_URL = `${portfolio.url}${BASE_PATH}`;

export default defineConfig({
  base: `${BASE_PATH}/`,
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "production",
        checks: [servesPage({ url: `${SITE_URL}/`, marker: 'property="og:title"' })],
      }),
    },
  },
  test: { include: ["src/**/*.test.ts"], isolate: true },
  plugins: [
    lapse(),
    plover(),
    siteOgImage({
      name: COPY.title,
      description: COPY.description,
      host: `${new URL(portfolio.url).host}${BASE_PATH}`,
      paper: "#ffffff",
      ink: "#202122",
      subtle: "#54595d",
      face: "sans",
      ornament: "rule",
    }),
  ],
});

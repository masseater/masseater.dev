import {
  alchemyTasks,
  deployCheckedBy,
  servesPage,
} from "@masseater.dev/cloudflare-account/run-tasks";
import { effectUiMarkdownPlugin } from "@masseater.dev/entry-markdown/vite";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { plover } from "@masseater.dev/plover/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { defineConfig } from "vite-plus";

import { remarkWikiLink } from "./src/app/vite/remark-wiki-link.ts";
import { BASE_PATH, site } from "./src/shared/config/site.ts";

export default defineConfig({
  base: `${BASE_PATH}/`,
  run: {
    tasks: {
      ...alchemyTasks,
      "deploy:production": deployCheckedBy({
        stage: "production",
        checks: [servesPage({ url: `${site.url}/`, marker: 'property="og:title"' })],
      }),
    },
  },
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    lapse(),
    plover(),
    effectUiMarkdownPlugin([remarkWikiLink]),
    siteOgImage({
      name: site.name,
      description: site.tagline,
      host: site.displayHost,
      paper: "#ffffff",
      ink: "#202122",
      subtle: "#54595d",
      face: "serif",
      ornament: "rule",
    }),
  ],
});

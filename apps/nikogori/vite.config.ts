import { ownerSiteRun, servesPage } from "@masseater.dev/cloudflare-account/run-tasks";
import { ogImageTags } from "@masseater.dev/og-card/head";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { browserTest } from "@r_masseater/masseater-utils/browser-test/vite";
import { lapse } from "@r_masseater/masseater-utils/lapse";
import { staticPageHeaders } from "@r_masseater/masseater-utils/security-headers/vite";
import { webAnalyticsBeacon } from "@r_masseater/masseater-utils/ui/web-analytics";
import { Array as Arr, Record as Rec, pipe } from "effect";
import { defineConfig } from "vite-plus";

import {
  ASSETS_DIR,
  BASE_DIR,
  CF_BEACON_TOKEN,
  DISPLAY_HOST,
  OUTDIR,
  PAGES,
  SITE_URL,
} from "./src/shared/config/index.ts";

const pagePath = (page: string): string =>
  decodeURIComponent(new URL(`pages/${BASE_DIR}/${page}/index.html`, import.meta.url).pathname);

const NAME = "Nikogori";

const DESCRIPTION = "AI がコードだけで描いた絵";

const beacon = webAnalyticsBeacon(CF_BEACON_TOKEN);

const browser = browserTest({ width: 1000, height: 720 });

export default defineConfig({
  ...browser,
  test: { ...browser.test, dir: import.meta.dirname, include: ["src/**/*.test.ts"] },
  run: ownerSiteRun([servesPage({ url: `${SITE_URL}/`, marker: NAME })]),
  root: "pages",
  publicDir: "../public",
  build: {
    outDir: `../${OUTDIR}`,
    emptyOutDir: true,
    assetsDir: ASSETS_DIR,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: pipe(
        PAGES,
        Arr.map((page): readonly [string, string] => [page, pagePath(page)]),
        Rec.fromEntries,
      ),
    },
  },
  plugins: [
    lapse(),
    siteOgImage({
      name: NAME,
      description: DESCRIPTION,
      host: DISPLAY_HOST,
      paper: "#cdc7be",
      ink: "#2a2530",
      subtle: "#4f4857",
      face: "sans",
      ornament: "frame",
      directory: BASE_DIR,
    }),
    staticPageHeaders({
      assetsDir: ASSETS_DIR,
      home: BASE_DIR,
      scriptSources: {},
      permissions: {},
      headTags: [
        ...ogImageTags({ siteUrl: SITE_URL, alt: NAME }),
        {
          tag: "script",
          attrs: {
            defer: true,
            src: beacon.src,
            integrity: beacon.integrity,
            crossorigin: beacon.crossOrigin,
            "data-cf-beacon": beacon["data-cf-beacon"],
          },
          injectTo: "head",
        },
      ],
    }),
  ],
});

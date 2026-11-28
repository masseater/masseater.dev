import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { ogImageTags } from "@masseater.dev/og-card/head";
import { siteOgImage } from "@masseater.dev/og-card/vite";
import { CF_BEACON_TOKEN, webAnalyticsBeacon } from "@masseater.dev/ui/web-analytics";
import { Array as Arr, Record as Rec, pipe } from "effect";
import { staticPageHeaders } from "security-headers/vite";
import { defineConfig } from "vite-plus";

import { ASSETS_DIR, HOST, OUTDIR, PAGES } from "./src/shared/config/index.ts";

const pagePath = (page: string): string =>
  decodeURIComponent(new URL(`pages/${page}/index.html`, import.meta.url).pathname);

const NAME = "Nikogori";

const DESCRIPTION = "AI がコードだけで描いた絵";

const beacon = webAnalyticsBeacon(CF_BEACON_TOKEN);

export default defineConfig({
  run: ownerSiteRun,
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
    siteOgImage({
      name: NAME,
      description: DESCRIPTION,
      host: HOST,
      paper: "#cdc7be",
      ink: "#2a2530",
      subtle: "#4f4857",
      face: "sans",
      ornament: "frame",
    }),
    staticPageHeaders({
      assetsDir: ASSETS_DIR,
      scriptSources: {},
      permissions: {},
      headTags: [
        ...ogImageTags({ origin: `https://${HOST}`, alt: NAME }),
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

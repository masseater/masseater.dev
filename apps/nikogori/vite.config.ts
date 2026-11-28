import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { CF_BEACON_TOKEN, webAnalyticsBeacon } from "@masseater.dev/ui/web-analytics";
import { Array as Arr, Record as Rec, pipe } from "effect";
import { staticPageHeaders } from "security-headers/vite";
import { defineConfig } from "vite-plus";

import { ASSETS_DIR, OUTDIR, PAGES } from "./src/shared/config/index.ts";

const pagePath = (page: string): string =>
  decodeURIComponent(new URL(`pages/${page}/index.html`, import.meta.url).pathname);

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
    staticPageHeaders({
      assetsDir: ASSETS_DIR,
      scriptSources: {},
      permissions: {},
      headTags: [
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

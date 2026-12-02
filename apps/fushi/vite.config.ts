import { browserTest } from "@masseater.dev/browser-test/vite";
import { ownerSiteRun } from "@masseater.dev/cloudflare-account/owner-site-run";
import { servesPage } from "@masseater.dev/cloudflare-account/run-tasks";
import { CF_BEACON_TOKEN, webAnalyticsBeacon } from "@masseater.dev/ui/web-analytics";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { staticPageHeaders } from "security-headers/vite";
import { defineConfig } from "vite-plus";

import { ASSETS_DIR, BASE_DIR, OUTDIR, SITE_URL } from "./src/shared/config/index.ts";

const beacon = webAnalyticsBeacon(CF_BEACON_TOKEN);

const browser = browserTest({ width: 1280, height: 820 });

export default defineConfig({
  ...browser,
  run: ownerSiteRun([servesPage({ url: `${SITE_URL}/`, marker: "<title>ふし</title>" })]),
  build: {
    outDir: OUTDIR,
    emptyOutDir: true,
    assetsDir: ASSETS_DIR,
    rollupOptions: { input: { [BASE_DIR]: `${BASE_DIR}/index.html` } },
  },
  plugins: [
    tailwindcss(),
    viteReact(),
    staticPageHeaders({
      assetsDir: ASSETS_DIR,
      home: BASE_DIR,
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

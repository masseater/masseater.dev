import { staticPageHeaders } from "@r_masseater/masseater-utils/security-headers/vite";
import { webAnalyticsBeacon } from "@r_masseater/masseater-utils/ui/web-analytics";
import type { Plugin } from "vite-plus";

import {
  ASSETS_DIR,
  CF_BEACON_TOKEN,
  PAGE_PERMISSIONS,
  PAGE_SCRIPT_SOURCES,
} from "#/shared/config/index.ts";

const beacon = webAnalyticsBeacon(CF_BEACON_TOKEN);

export const labHeaders = (): Plugin =>
  staticPageHeaders({
    assetsDir: ASSETS_DIR,
    scriptSources: PAGE_SCRIPT_SOURCES,
    permissions: PAGE_PERMISSIONS,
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
  });

import { staticPageHeaders } from "@r_masseater/masseater-utils/security-headers/vite";
import type { Plugin } from "vite-plus";

import { ASSETS_DIR, PAGE_PERMISSIONS, PAGE_SCRIPT_SOURCES } from "#/shared/config/index.ts";

export const labHeaders = (): Plugin =>
  staticPageHeaders({
    assetsDir: ASSETS_DIR,
    scriptSources: PAGE_SCRIPT_SOURCES,
    permissions: PAGE_PERMISSIONS,
    headTags: [],
  });

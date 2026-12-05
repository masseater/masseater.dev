import { EMBEDDED_VIDEO_SOURCES } from "@r_masseater/masseater-utils/security-headers";

import type { BucketSite } from "./bucket-site.ts";

export const MED_DB_SITE = {
  host: "med-db.masseater.dev",
  workerPaths: [
    "/mcp*",
    "/api/*",
    "/.well-known/*",
    "/admin/*",
    "/assets/*",
    "/search*",
    "/_*",
    "/favicon.ico",
    "/icon.svg",
    "/apple-touch-icon.png",
  ],
  sources: EMBEDDED_VIDEO_SOURCES,
} as const satisfies BucketSite;

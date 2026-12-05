import { MED_DB_SITE } from "@masseater.dev/cloudflare-account/bucket-site";

export const ZONE_NAME = "masseater.dev";

export const SITE_HOST = MED_DB_SITE.host;

export const SITE_ORIGIN: `https://${string}` = `https://${SITE_HOST}`;

const MCP_PATH = "/mcp";

export const MCP_URL = `${SITE_ORIGIN}${MCP_PATH}`;

export const WORKER_PATHS = MED_DB_SITE.workerPaths;

export const CONSENT_SCOPE = "曲・メドレー・担当者の登録と編集を許可します";

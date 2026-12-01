export const ZONE_NAME = "masseater.dev";

export const SITE_HOST = `med-db.${ZONE_NAME}`;

export const SITE_ORIGIN = `https://${SITE_HOST}`;

const MCP_PATH = "/mcp";

export const MCP_URL = `${SITE_ORIGIN}${MCP_PATH}`;

export const WORKER_PATHS = [
  "/mcp*",
  "/api/*",
  "/.well-known/*",
  "/admin/*",
  "/assets/*",
  "/app/assets/*",
  "/app/favicon.ico",
  "/app/icon.svg",
  "/app/apple-touch-icon.png",
] as const;

export const CONSENT_SCOPE = "曲・メドレー・担当者の登録と編集を許可します";

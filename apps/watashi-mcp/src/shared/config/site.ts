import {
  CONVERSATIONS_PATH,
  MCP_PATH,
  MEMORIES_PATH,
  SITE_ORIGIN,
} from "@masseater.dev/watashi-protocol";

export const SITE_NAME = "watashi-mcp";

export const MCP_URL = `${SITE_ORIGIN}${MCP_PATH}`;

export const INTAKE_PATHS = [CONVERSATIONS_PATH, MEMORIES_PATH] as const;

export {
  INTAKE_HOST,
  MCP_PATH,
  MEMORIES_PATH,
  SITE_HOST,
  SITE_ORIGIN,
} from "@masseater.dev/watashi-protocol";

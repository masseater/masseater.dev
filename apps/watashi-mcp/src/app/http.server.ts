import { webRoutes } from "@masseater.dev/plover/worker";
import { CONVERSATIONS_PATH, TOKENS_PATH } from "@masseater.dev/watashi-protocol";

import { MCP_PATH, MEMORIES_PATH } from "#/shared/config/index.ts";

import {
  handleApiTokens,
  handleConversations,
  handleMemories,
  serveMcp,
} from "./mcp/index.server.ts";

const ENDPOINTS = [
  { methods: ["GET", "POST", "DELETE"], path: MCP_PATH, serve: serveMcp },
  { methods: ["GET", "PUT"], path: CONVERSATIONS_PATH, serve: handleConversations },
  { methods: ["*"], path: MEMORIES_PATH, serve: handleMemories },
  { methods: ["GET", "POST", "DELETE"], path: TOKENS_PATH, serve: handleApiTokens },
] as const;

/** @stability experimental */
export const watashiHttp = webRoutes(ENDPOINTS);

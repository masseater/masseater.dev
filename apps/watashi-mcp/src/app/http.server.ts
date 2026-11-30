import { ownerAuthEndpoints } from "@masseater.dev/owner-auth/server";
import { webRoutes } from "@masseater.dev/plover/worker";
import { Layer } from "effect";
import { securityHeaders } from "security-headers/http";

import {
  handleApiTokens,
  handleAuth,
  handleConversations,
  handleMemories,
  serveMcp,
} from "./mcp/index.server.ts";

const ENDPOINTS = [
  ...ownerAuthEndpoints({ mcp: serveMcp, auth: handleAuth }),
  { methods: ["GET", "PUT"], path: "/api/conversations", serve: handleConversations },
  { methods: ["*"], path: "/api/memories", serve: handleMemories },
  { methods: ["GET", "POST", "DELETE"], path: "/api/tokens", serve: handleApiTokens },
] as const;

/** @stability experimental */
export const watashiHttp = Layer.mergeAll(webRoutes(ENDPOINTS), securityHeaders);

import { floodGuarded } from "@masseater.dev/owner-auth/server";
import { env } from "cloudflare:workers";

import { createAuth } from "#/shared/auth/index.server.ts";

import { gateOf } from "./bindings.server.ts";
import { serveApiTokens, serveConversations, serveMemories } from "./conversation-api.server.ts";
import { serveMcpOf } from "./serve-mcp.server.ts";

const gate = gateOf(env);

export const serveMcp = serveMcpOf({ env, gate });

export const handleConversations = serveConversations(gate);

export const handleMemories = serveMemories(gate);

export const handleApiTokens = serveApiTokens(gate);

export const handleAuth = floodGuarded(env.AUTH_LIMITER)((request) =>
  createAuth(env).handler(request),
);

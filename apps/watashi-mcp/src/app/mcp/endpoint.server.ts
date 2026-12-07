import { env } from "cloudflare:workers";

import { gateOf } from "./bindings.server.ts";
import { serveApiTokens, serveConversations, serveMemories } from "./conversation-api.server.ts";
import { serveMcpOf } from "./serve-mcp.server.ts";

const gate = gateOf(env);

export const serveMcp = serveMcpOf(env);

export const handleConversations = serveConversations(gate);

export const handleMemories = serveMemories(gate);

export const handleApiTokens = serveApiTokens(gate);

import { env } from "cloudflare:workers";

import { gateOf } from "./bindings.server.ts";
import { serveConversations, serveMemories } from "./conversation-api.server.ts";
import { serveMcpOf } from "./serve-mcp.server.ts";

/** @hime5 watashi-mcp.endpoint.server.gate */
const gate = gateOf(env);

export const serveMcp = serveMcpOf(env);

export const handleConversations = serveConversations(gate);

export const handleMemories = serveMemories(gate);

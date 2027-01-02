import { McpServer } from "@modelcontextprotocol/server";

import { SERVER_NAME } from "#/config/index.ts";

import { registerSearchTools } from "./search-posts/index.ts";
import type { TokenBroker } from "./search-posts/index.ts";

/** @hime5 twilog-mcp.tools.server-info */
const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

export const registerTools = (broker: TokenBroker): McpServer =>
  registerSearchTools(broker)(new McpServer(SERVER_INFO));

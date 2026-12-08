import { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import type { ToolRun } from "#/api/index.server.ts";
import { SITE_NAME, SITE_ORIGIN } from "#/config/index.ts";
import { registerWatashiTools } from "#/manage-memory/index.server.ts";
import { registerLifeTools } from "#/record-life/index.server.ts";
import { registerConversationTools } from "#/store-conversations/index.server.ts";

import type { WatashiServices } from "./layer.server.ts";
import { registerMoneyTools } from "./money-tools.server.ts";

/** @hime5 watashi-mcp.tools.server.server-info */
const SERVER_INFO = { name: SITE_NAME, version: "0.0.0", websiteUrl: SITE_ORIGIN };

/** @internal */
export const registerTools = (runTool: ToolRun<WatashiServices>) => (): McpServer =>
  pipe(
    new McpServer(SERVER_INFO),
    registerLifeTools(runTool),
    registerWatashiTools(runTool),
    registerConversationTools(runTool),
    registerMoneyTools(runTool),
  );

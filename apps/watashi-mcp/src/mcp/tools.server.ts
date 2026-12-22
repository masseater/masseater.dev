import type { McpServer } from "@modelcontextprotocol/server";
import { flow } from "effect";

import type { ToolRun } from "#/api/index.server.ts";
import { registerWatashiTools } from "#/manage-memory/index.server.ts";
import { registerLifeTools } from "#/record-life/index.server.ts";
import { registerConversationTools } from "#/store-conversations/index.server.ts";

import type { WatashiServices } from "./layer.server.ts";
import { registerMoneyTools } from "./money-tools.server.ts";

/** @internal */
export const registerTools = (
  runTool: ToolRun<WatashiServices>,
): ((server: McpServer) => McpServer) =>
  flow(
    registerLifeTools(runTool),
    registerWatashiTools(runTool),
    registerConversationTools(runTool),
    registerMoneyTools(runTool),
  );

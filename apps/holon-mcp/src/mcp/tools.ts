import { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import type { RequestBindings } from "#/claude-request/index.ts";
import { SERVER_NAME } from "#/config/index.ts";
import { registerClaudeRequestTools, registerRoutineTools } from "#/request-claude/index.ts";
import { registerScheduleTools } from "#/run-schedules/index.ts";

/** @hime5 holon-mcp.tools.server-info */
const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

const serverOf = (): McpServer => new McpServer(SERVER_INFO);

export const registerTools = (env: RequestBindings): McpServer =>
  pipe(
    serverOf(),
    registerClaudeRequestTools(env),
    registerRoutineTools(env),
    registerScheduleTools(env),
  );

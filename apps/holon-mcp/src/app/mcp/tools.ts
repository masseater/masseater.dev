import { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import {
  registerClaudeRequestTools,
  registerRoutineTools,
} from "#/features/request-claude/index.ts";
import { registerScheduleTools } from "#/features/run-schedules/index.ts";
import type { RequestBindings } from "#/shared/claude-request/index.ts";
import { SERVER_NAME } from "#/shared/config/index.ts";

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

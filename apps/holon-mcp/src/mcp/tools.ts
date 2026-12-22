import type { McpServerFactory } from "@modelcontextprotocol/server";
import { flow } from "effect";

import type { RequestBindings } from "#/claude-request/index.ts";
import { registerClaudeRequestTools, registerRoutineTools } from "#/request-claude/index.ts";
import { registerScheduleTools } from "#/run-schedules/index.ts";

import { holonFactory } from "./skills.ts";

export const holonServer = (env: RequestBindings): McpServerFactory =>
  holonFactory(
    flow(registerClaudeRequestTools(env), registerRoutineTools(env), registerScheduleTools(env)),
  );

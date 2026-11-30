import { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import { registerScheduleTools } from "#/features/run-schedules/index.ts";
import type { ScheduleBindings } from "#/features/run-schedules/index.ts";
import { SERVER_NAME } from "#/shared/config/index.ts";

const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

export const serverOf = (): McpServer => new McpServer(SERVER_INFO);

export const registerTools = (env: ScheduleBindings): McpServer =>
  pipe(serverOf(), registerScheduleTools(env));

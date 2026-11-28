import { accessMcpRoute } from "@masseater.dev/mcp-tool-call";

import type { AppEnv } from "#/shared/config/index.ts";

import { routineFactory, sundriesFactory } from "./skills.ts";
import { registerRoutineServer, registerTools } from "./tools.ts";

export const serveMcp = accessMcpRoute<AppEnv>((env) => ({
  teamDomain: env.ACCESS_TEAM_DOMAIN,
  audience: env.ACCESS_AUDIENCE,
  register: sundriesFactory(() => registerTools(env)),
  dataset: env.TOOL_CALLS,
}));

export const serveRoutineMcp = accessMcpRoute<AppEnv>((env) => ({
  teamDomain: env.ACCESS_TEAM_DOMAIN,
  audience: env.ACCESS_AUDIENCE,
  register: routineFactory(() => registerRoutineServer(env)),
  dataset: env.TOOL_CALLS,
}));

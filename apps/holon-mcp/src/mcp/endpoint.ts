import { accessMcpRoute } from "@masseater.dev/mcp-tool-call";

import type { AppEnv } from "#/config/index.ts";

import { holonServer } from "./tools.ts";

export const serveMcp = accessMcpRoute<AppEnv>((env) => ({
  teamDomain: env.ACCESS_TEAM_DOMAIN,
  audience: env.ACCESS_AUDIENCE,
  register: holonServer(env),
  dataset: env.TOOL_CALLS,
}));

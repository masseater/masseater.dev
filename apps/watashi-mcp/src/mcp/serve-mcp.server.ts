import { accessMcpRoute } from "@masseater.dev/mcp-tool-call";

import type { AccessBindings } from "#/auth/index.server.ts";

import type { WatashiBindings } from "./layer.server.ts";
import { toolRunOf } from "./layer.server.ts";
import { registerTools } from "./tools.server.ts";
import { watashiServer } from "./watashi-server.server.ts";

/** @hime5 watashi-mcp.mcp.serve-mcp.mcp-bindings */
export type McpBindings = WatashiBindings &
  AccessBindings &
  Readonly<{ TOOL_CALLS: AnalyticsEngineDataset }>;

/** @internal */
export const serveMcpOf = accessMcpRoute<McpBindings>((bindings) => ({
  teamDomain: bindings.ACCESS_TEAM_DOMAIN,
  audience: bindings.ACCESS_AUDIENCE,
  register: watashiServer(registerTools(toolRunOf(bindings))),
  dataset: bindings.TOOL_CALLS,
}));

import { requireMcpAuth } from "@better-auth/mcp";
import { meteredMcpHandler, readOnlyTools } from "@masseater.dev/mcp-tool-call";
import { MCP_READ_SCOPE } from "@masseater.dev/watashi-protocol";
import { Effect, Option } from "effect";

import { apiTokenOf, asTokenHolder } from "#/entities/api-token/index.server.ts";
import type { Gate } from "#/entities/api-token/index.server.ts";
import { createAuth } from "#/shared/auth/index.server.ts";
import { MCP_URL } from "#/shared/config/index.ts";

import type { WatashiBindings, WatashiServices } from "./layer.server.ts";
import { toolRunOf } from "./layer.server.ts";
import { registerTools } from "./tools.server.ts";
import { watashiServer } from "./watashi-server.server.ts";

const TOKEN_CLIENT = { client_id: "api-token" };

/** @internal */
export const serveMcpOf = (
  input: Readonly<{
    env: WatashiBindings & Readonly<{ TOOL_CALLS: AnalyticsEngineDataset }>;
    gate: Gate<WatashiServices>;
  }>,
) => {
  const { env, gate } = input;
  const runTool = toolRunOf(env);
  const handler = meteredMcpHandler(env.TOOL_CALLS)(watashiServer(registerTools(runTool)));
  const readOnlyHandler = meteredMcpHandler(env.TOOL_CALLS)(
    watashiServer(() => readOnlyTools(registerTools(runTool)())),
  );
  const tokenMcp = (request: Request): ((token: string) => Promise<Response>) =>
    asTokenHolder(gate)({
      request,
      scope: MCP_READ_SCOPE,
      handle: () => Effect.promise(() => readOnlyHandler(request, TOKEN_CLIENT)),
    });
  return (request: Request): Promise<Response> =>
    Option.match(apiTokenOf(request), {
      onNone: () => requireMcpAuth(createAuth(env), handler, { resource: MCP_URL })(request),
      onSome: tokenMcp(request),
    });
};

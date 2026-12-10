import type {
  CallToolResult,
  McpServer,
  StandardSchemaWithJSON,
} from "@modelcontextprotocol/server";
import { Option } from "effect";
import type { Effect } from "effect";

import type { Runner, Services } from "./tool-result.ts";

/**
 * @hime5 sts2-mcp.define-tool.tool
 * @internal
 */
export type Tool = (run: Runner) => (server: McpServer) => void;

/** @internal */
export const defineTool =
  <Input>({
    name,
    description,
    inputSchema,
    outputSchema,
    handle,
  }: Readonly<{
    name: string;
    description: string;
    inputSchema: StandardSchemaWithJSON<unknown, Input>;
    outputSchema?: StandardSchemaWithJSON;
    handle: (input: Input) => Effect.Effect<CallToolResult, never, Services>;
  }>): Tool =>
  (run) =>
  (server) => {
    server.registerTool(
      name,
      {
        description,
        inputSchema,
        ...Option.match(Option.fromNullishOr(outputSchema), {
          onNone: () => ({}),
          onSome: (schema) => ({ outputSchema: schema }),
        }),
      },
      (input) => run(handle(input)),
    );
  };

/** @internal */
export const registerToolList =
  (tools: readonly Tool[]) =>
  (run: Runner) =>
  (server: McpServer): McpServer => {
    for (const tool of tools) {
      tool(run)(server);
    }
    return server;
  };

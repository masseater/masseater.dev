import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, Layer, pipe } from "effect";
import { FetchHttpClient } from "effect/http";

import type { Services } from "#/api/index.ts";
import { vmLayer } from "#/api/index.ts";
import { registerTools } from "#/tools.ts";

/** @hime5 sts2-mcp.sts2-mcp-command.server-info */
const SERVER_INFO = { name: "sts2", version: "0.1.0" };

/** @hime5 sts2-mcp.sts2-mcp-command.stdin-closed */
const stdinClosed: Effect.Effect<void> = Effect.callback((resume) => {
  globalThis.process.stdin.once("end", () => {
    resume(Effect.void);
  });
});

/** @hime5 sts2-mcp.sts2-mcp-command.serve */
const serve = Effect.gen(function* serve() {
  const context = yield* Effect.context<Services>();
  const server = registerTools(Effect.runPromiseWith(context))(new McpServer(SERVER_INFO));
  yield* Effect.promise(() => server.connect(new StdioServerTransport()));
  yield* stdinClosed;
});

/** @hime5 sts2-mcp.sts2-mcp-command.mcp-layer */
const mcpLayer = Layer.effectDiscard(serve).pipe(Layer.provide([vmLayer, FetchHttpClient.layer]));

export const runSts2Mcp = (): void => {
  pipe(mcpLayer, Layer.build, Effect.asVoid, Effect.scoped, runMain("sts2-mcp"));
};

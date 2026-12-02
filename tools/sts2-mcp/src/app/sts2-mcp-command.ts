import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect, Layer, pipe } from "effect";
import { FetchHttpClient } from "effect/http";

import { registerTools } from "#/app/tools.ts";
import type { Services } from "#/shared/api/index.ts";
import { vmLayer } from "#/shared/api/index.ts";

const SERVER_INFO = { name: "sts2", version: "0.1.0" };

const stdinClosed: Effect.Effect<void> = Effect.callback((resume) => {
  globalThis.process.stdin.once("end", () => {
    resume(Effect.void);
  });
});

const serve = Effect.gen(function* serve() {
  const context = yield* Effect.context<Services>();
  const server = registerTools(Effect.runPromiseWith(context))(new McpServer(SERVER_INFO));
  yield* Effect.promise(() => server.connect(new StdioServerTransport()));
  yield* stdinClosed;
});

const mcpLayer = Layer.effectDiscard(serve).pipe(Layer.provide([vmLayer, FetchHttpClient.layer]));

export const runSts2Mcp = (): void => {
  pipe(mcpLayer, Layer.build, Effect.asVoid, Effect.scoped, runMain("sts2-mcp"));
};

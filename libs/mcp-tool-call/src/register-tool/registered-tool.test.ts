import { it } from "@effect/vitest";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { McpServer } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { expect } from "vite-plus/test";

import { registeredTool } from "./registered-tool.ts";

/** @hime5 mcp-tool-call.register-tool.registered-tool.no-arguments */
const NoArguments = pipe(
  Schema.Struct({}),
  Schema.toStandardSchemaV1,
  Schema.toStandardJSONSchemaV1,
);

const answered = (): { content: { type: "text"; text: string }[] } => ({
  content: [{ type: "text", text: "ok" }],
});

const built = (): McpServer =>
  pipe(
    new McpServer({ name: "fixture", version: "0.0.0" }),
    registeredTool(
      {
        name: "look",
        description: "Reads.",
        inputSchema: NoArguments,
        annotations: { readOnlyHint: true },
      },
      answered,
    ),
    registeredTool(
      {
        name: "change",
        description: "Writes.",
        inputSchema: NoArguments,
        annotations: { readOnlyHint: false },
      },
      answered,
    ),
    registeredTool(
      { name: "unmarked", description: "Says nothing.", inputSchema: NoArguments, annotations: {} },
      answered,
    ),
  );

const namesOf = Effect.fn(function* namesOf(server: McpServer) {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "fixture-client", version: "0.0.0" });
  yield* Effect.promise(() => server.connect(serverSide));
  yield* Effect.promise(() => client.connect(clientSide));
  const { tools } = yield* Effect.promise(() => client.listTools());
  return pipe(
    tools,
    Arr.map(({ name }) => name),
  );
});

it.effect("lists every registered tool", () =>
  Effect.gen(function* listedAll() {
    const names = yield* namesOf(built());

    expect(names).toStrictEqual(["look", "change", "unmarked"]);
  }),
);

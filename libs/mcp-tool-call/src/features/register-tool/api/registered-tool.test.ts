import { it } from "@effect/vitest";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { McpServer } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Schema, pipe } from "effect";
import { expect } from "vite-plus/test";

import { readOnlyTools, registeredTool } from "./registered-tool.ts";

const Empty = pipe(Schema.Struct({}), Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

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
        inputSchema: Empty,
        annotations: { readOnlyHint: true },
      },
      answered,
    ),
    registeredTool(
      {
        name: "change",
        description: "Writes.",
        inputSchema: Empty,
        annotations: { readOnlyHint: false },
      },
      answered,
    ),
    registeredTool(
      { name: "unmarked", description: "Says nothing.", inputSchema: Empty, annotations: {} },
      answered,
    ),
  );

const namesOf = Effect.fn("fixture.names")(function* namesOf(server: McpServer) {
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

it.effect("lists every tool before the filter", () =>
  Effect.gen(function* listedAll() {
    const names = yield* namesOf(built());

    expect(names).toStrictEqual(["look", "change", "unmarked"]);
  }),
);

it.effect("keeps only the tools that declare they are read-only", () =>
  Effect.gen(function* listedReadOnly() {
    const names = yield* namesOf(readOnlyTools(built()));

    expect(names).toStrictEqual(["look"]);
  }),
);

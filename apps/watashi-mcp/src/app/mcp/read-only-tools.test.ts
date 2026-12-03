import { it } from "@effect/vitest";
import { readOnlyTools } from "@masseater.dev/mcp-tool-call";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import type { Tool } from "@modelcontextprotocol/client";
import type { McpServer } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Option, pipe } from "effect";
import { expect } from "vite-plus/test";

import type { ToolRun } from "#/shared/api/index.server.ts";

import type { WatashiServices } from "./layer.server.ts";
import { registerTools } from "./tools.server.ts";

const NONE = 0;

const NEVER_RUN: ToolRun<WatashiServices> = () => () => Promise.reject(new Error("not run"));

const listed = Effect.fn("fixture.list")(function* listed(server: McpServer) {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "fixture-client", version: "0.0.0" });
  yield* Effect.promise(() => server.connect(serverSide));
  yield* Effect.promise(() => client.connect(clientSide));
  const { tools } = yield* Effect.promise(() => client.listTools());
  return tools;
});

const declaresReadOnly = (tool: Tool): boolean =>
  pipe(
    Option.fromNullishOr(tool.annotations),
    Option.flatMap((annotations) => Option.fromNullishOr(annotations.readOnlyHint)),
    Option.contains(true),
  );

it.effect("a read-only token sees read tools only and cannot issue tokens", () =>
  Effect.gen(function* readOnlyListing() {
    const all = yield* listed(registerTools(NEVER_RUN)());
    const readOnly = yield* listed(readOnlyTools(registerTools(NEVER_RUN)()));
    const names = pipe(
      readOnly,
      Arr.map(({ name }) => name),
    );

    expect(names).not.toContain("api_token_issue");

    const everyReadOnly = pipe(readOnly, Arr.every(declaresReadOnly));

    expect(everyReadOnly).toBe(true);
    expect(readOnly.length).toBeGreaterThan(NONE);
    expect(readOnly.length).toBeLessThan(all.length);
  }),
);

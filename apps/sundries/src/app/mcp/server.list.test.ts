import { expect, it } from "@effect/vitest";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { McpServerFactory } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Schema, String as Str } from "effect";

import { sundriesFactory } from "./skills.ts";
import { registerTools } from "./tools.ts";
import type { ToolBindings } from "./tools.ts";

const OK = 200;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const candidate: unknown = Object.create(null);

const isBindings = (value: unknown): value is ToolBindings =>
  typeof value === "object" && value !== null;

const unbound = Effect.succeed(candidate).pipe(
  Effect.filterOrFail(isBindings, () => new Error("no bindings")),
  Effect.orDie,
);

const listed = (
  factory: McpServerFactory,
): Effect.Effect<Readonly<{ status: number; text: string }>> =>
  Effect.gen(function* listTools() {
    const body = yield* encodeJson({ jsonrpc: "2.0", id: 1, method: "tools/list" });
    const response = yield* Effect.promise(() =>
      createMcpHandler(factory).fetch(
        new Request("https://sundries.masseater.dev/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      ),
    );
    const text = yield* Effect.promise(() => response.text());
    return { status: response.status, text };
  }).pipe(Effect.orDie);

it.effect("the sundries server answers requests with its skills attached", () =>
  Effect.gen(function* sundries() {
    const bindings = yield* unbound;
    const { status } = yield* listed(sundriesFactory(() => registerTools(bindings)));
    expect(status).toBe(OK);
  }),
);

it.effect("the one server the portal lists serves the tools that routines and threads call", () =>
  Effect.gen(function* routineTools() {
    const bindings = yield* unbound;
    const { text } = yield* listed(sundriesFactory(() => registerTools(bindings)));
    const missing = Arr.filter(
      ["take_claude_requests", "reply_to_request", "send_to_claude", "get_access_token"],
      (name) => !Str.includes(`"${name}"`)(text),
    );
    expect(missing).toStrictEqual([]);
  }),
);

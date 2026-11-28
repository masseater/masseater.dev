import { expect, it } from "@effect/vitest";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { McpServerFactory } from "@modelcontextprotocol/server";
import { Effect, Schema } from "effect";

import { routineFactory, sundriesFactory } from "./skills.ts";
import { serverOf } from "./tools.ts";

const OK = 200;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const listStatus = (factory: McpServerFactory): Effect.Effect<number> =>
  Effect.gen(function* listed() {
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
    return response.status;
  }).pipe(Effect.orDie);

it.effect("the sundries server answers requests with its skills attached", () =>
  Effect.gen(function* sundries() {
    const status = yield* listStatus(sundriesFactory(serverOf));
    expect(status).toBe(OK);
  }),
);

it.effect("the routine server answers requests with its skills attached", () =>
  Effect.gen(function* routine() {
    const status = yield* listStatus(routineFactory(serverOf));
    expect(status).toBe(OK);
  }),
);

import { it } from "@effect/vitest";
import { Array as Arr, Effect, Option, pipe } from "effect";
import { describe, expect } from "vite-plus/test";

import { findingOfCall } from "./outcome.ts";
import { outcomeOfReported, portalCallsOf } from "./portal-calls.ts";
import type { PortalCall, PortalTool, Reported } from "./portal-calls.ts";

/** @hime5 monkey-test.portal-calls.test.seed */
const SEED = 1;

/** @hime5 monkey-test.portal-calls.test.long-text */
const LONG_TEXT = 10_000;

/** @hime5 monkey-test.portal-calls.test.text */
const text = { type: "object", properties: { query: { type: "string" } }, required: ["query"] };

/** @hime5 monkey-test.portal-calls.test.tools */
const tools: readonly PortalTool[] = [
  { name: "alpha_read", inputSchema: text, annotations: { readOnlyHint: true } },
  { name: "alpha_write", inputSchema: text, annotations: { readOnlyHint: false } },
  { name: "alpha_unmarked", inputSchema: text },
  { name: "beta_read", inputSchema: text, annotations: { readOnlyHint: true } },
];

const kindOf = (reported: Reported): Option.Option<string> =>
  pipe(
    findingOfCall({
      host: "portal",
      tool: "alpha_read",
      label: "valid",
      outcome: outcomeOfReported(reported),
    }),
    Option.map(({ kind }) => kind),
  );

const plan = (servers: readonly string[]): Effect.Effect<readonly PortalCall[]> =>
  portalCallsOf({ tools, servers, seed: SEED });

describe("portalCallsOf", () => {
  it.effect("plans calls only for read-only tools of the named servers", () =>
    Effect.gen(function* readOnlyOfServer() {
      const calls = yield* plan(["alpha"]);

      expect(
        pipe(
          calls,
          Arr.map(({ tool }) => tool),
          Arr.dedupe,
        ),
      ).toStrictEqual(["alpha_read"]);
    }),
  );

  it.effect("plans the same calls for the same seed", () =>
    Effect.gen(function* sameSeed() {
      const first = yield* plan(["alpha", "beta"]);
      const second = yield* plan(["alpha", "beta"]);

      expect(second).toStrictEqual(first);
    }),
  );

  it.effect("writes a long text as a repeat so the plan stays small", () =>
    Effect.gen(function* repeated() {
      const calls = yield* plan(["alpha"]);
      const long = pipe(
        calls,
        Arr.findFirst(({ label }) => label === "query=long"),
        Option.map(({ arguments: found }) => found),
      );

      expect(long).toStrictEqual(Option.some({ query: { $repeat: "a", times: LONG_TEXT } }));
    }),
  );
});

describe("outcomeOfReported", () => {
  it("accepts an answer and an error that says what went wrong", () => {
    expect(kindOf({ kind: "answered" })).toStrictEqual(Option.none());
    expect(kindOf({ kind: "error", message: "query: Expected string" })).toStrictEqual(
      Option.none(),
    );
  });

  it("reports an error with no message, a server error and a missing answer", () => {
    expect(kindOf({ kind: "error", message: "" })).toStrictEqual(Option.some("mcp-contract"));
    expect(kindOf({ kind: "error", message: "Server error: HTTP 500" })).toStrictEqual(
      Option.some("mcp-server-error"),
    );
    expect(kindOf({ kind: "timeout" })).toStrictEqual(Option.some("mcp-hang"));
  });

  it("reports an answer that breaks its own schema, a listed tool that is missing and a platform error code in the text", () => {
    expect(
      kindOf({
        kind: "error",
        message: "Output validation error: Invalid structured content for tool profile: traits",
      }),
    ).toStrictEqual(Option.some("mcp-contract"));
    expect(kindOf({ kind: "error", message: 'Tool "alpha_read" not found' })).toStrictEqual(
      Option.some("mcp-contract"),
    );
    expect(
      kindOf({
        kind: "error",
        message: "slide index failed: VECTOR_GET_ERROR (code = 40006): id too long",
      }),
    ).toStrictEqual(Option.some("mcp-server-error"));
  });
});

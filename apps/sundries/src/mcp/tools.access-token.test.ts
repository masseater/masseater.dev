import { expect, it } from "@effect/vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Effect, Schema, pipe, String as Str, Array as Arr, Option } from "effect";

import { registerBrokerTools } from "#/broker-credentials/index.ts";
import type { BrokerBindings } from "#/broker-credentials/index.ts";

import { sundriesFactory } from "./skills.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 sundries.tools.access-token.test.data-prefix */
const DATA_PREFIX = "data: ";

const dataLineOf = (line: string): Option.Option<string> => {
  if (!Str.startsWith(DATA_PREFIX)(line) || line.length === DATA_PREFIX.length) {
    return Option.none();
  }
  return Option.some(Str.slice(DATA_PREFIX.length)(line));
};

/** @hime5 sundries.tools.access-token.test.text-content */
const TextContent = Schema.Struct({ type: Schema.String, text: Schema.String });

/** @hime5 sundries.tools.access-token.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(TextContent),
  isError: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 sundries.tools.access-token.test.tool-result */
const ToolResult = Schema.fromJsonString(Schema.Struct({ result: CallResult }));

const decodeToolResult = Schema.decodeEffect(ToolResult);

const callTool = ({
  register,
  name,
  arguments: input,
}: Readonly<{
  register: (server: McpServer) => McpServer;
  name: string;
  arguments: unknown;
}>): Effect.Effect<Readonly<{ isError: boolean; text: string }>> =>
  Effect.gen(function* callRegisteredTool() {
    const body = yield* encodeJson({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: input },
    });
    const response = yield* Effect.promise(() =>
      createMcpHandler(sundriesFactory(register)).fetch(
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
    const json = pipe(
      text,
      Str.split("\n"),
      Arr.findFirst(dataLineOf),
      Option.getOrElse(() => text),
    );
    const { result } = yield* decodeToolResult(json);
    return {
      isError: result.isError ?? false,
      text: pipe(
        result.content,
        Arr.map((item) => item.text),
        Arr.join("\n"),
      ),
    };
  }).pipe(Effect.orDie);

/** @hime5 sundries.tools.access-token.test.unused-routine */
const unusedRoutine: BrokerBindings["CLAUDE_ROUTINE"] = {
  register: () => Promise.reject(new Error("unused")),
  registerUsageToken: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.access-token.test.unused-tailnet */
const unusedTailnet: BrokerBindings["TAILNET"] = {
  join: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.access-token.test.unused-git-hub */
const unusedGitHub: BrokerBindings["AGENT_GITHUB"] = {
  token: () => Promise.reject(new Error("unused")),
};

type AccessTokens = BrokerBindings["ACCESS_OAUTH"];

/** @hime5 sundries.tools.access-token.test.site */
const SITE = "personal.masseater.dev";

const tokensAnswering = (answer: Awaited<ReturnType<AccessTokens["token"]>>): AccessTokens => ({
  token: () => Promise.resolve(answer),
});

const callWith = (tokens: AccessTokens, site: string): ReturnType<typeof callTool> =>
  callTool({
    register: registerBrokerTools({
      ACCESS_OAUTH: tokens,
      AGENT_GITHUB: unusedGitHub,
      CLAUDE_ROUTINE: unusedRoutine,
      TAILNET: unusedTailnet,
    }),
    name: "get_access_token",
    arguments: { site },
  });

it.effect("returns an issued token as a successful result", () =>
  Effect.gen(function* issued() {
    const outcome = yield* callWith(
      tokensAnswering({
        status: "ok",
        site: SITE,
        accessToken: "token",
        expiresAt: "2026-11-28T21:00:00.000Z",
      }),
      SITE,
    );

    expect(outcome.isError).toBe(false);
    expect(outcome.text).toContain("token");
  }),
);

it.effect("returns the login url while the owner has not logged in", () =>
  Effect.gen(function* login() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "login", site: SITE, loginUrl: "https://example.test/login" }),
      SITE,
    );

    expect(outcome.isError).toBe(false);
    expect(outcome.text).toContain("https://example.test/login");
  }),
);

it.effect("reports a failed broker as a tool error", () =>
  Effect.gen(function* failed() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "failed", site: SITE, message: "grant expired" }),
      SITE,
    );

    expect(outcome.isError).toBe(true);
    expect(outcome.text).toContain("grant expired");
  }),
);

it.effect("refuses a site that is not one of the owner's", () =>
  Effect.gen(function* unknownSite() {
    const outcome = yield* callWith(
      tokensAnswering({ status: "login", site: SITE, loginUrl: "x" }),
      "example.com",
    );

    expect(outcome.isError).toBe(true);
  }),
);

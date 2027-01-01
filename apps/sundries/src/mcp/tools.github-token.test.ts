import { expect, it } from "@effect/vitest";
import type { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, MutableRef, pipe, Schema, String as Str, Option } from "effect";

import { registerBrokerTools } from "#/broker-credentials/index.ts";
import type { BrokerBindings } from "#/broker-credentials/index.ts";

import { sundriesFactory } from "./skills.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 sundries.tools.github-token.test.data-prefix */
const DATA_PREFIX = "data: ";

const dataLineOf = (line: string): Option.Option<string> => {
  if (!Str.startsWith(DATA_PREFIX)(line) || line.length === DATA_PREFIX.length) {
    return Option.none();
  }
  return Option.some(Str.slice(DATA_PREFIX.length)(line));
};

/** @hime5 sundries.tools.github-token.test.text-content */
const TextContent = Schema.Struct({ type: Schema.String, text: Schema.String });

/** @hime5 sundries.tools.github-token.test.call-result */
const CallResult = Schema.Struct({
  content: Schema.Array(TextContent),
  isError: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 sundries.tools.github-token.test.tool-result */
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

type GitHubTokens = BrokerBindings["AGENT_GITHUB"];

type Request = Parameters<GitHubTokens["token"]>[number];

type Answer = Awaited<ReturnType<GitHubTokens["token"]>>;

/** @hime5 sundries.tools.github-token.test.unused-routine */
const unusedRoutine: BrokerBindings["CLAUDE_ROUTINE"] = {
  register: () => Promise.reject(new Error("unused")),
  registerUsageToken: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.github-token.test.unused-tailnet */
const unusedTailnet: BrokerBindings["TAILNET"] = {
  join: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.github-token.test.unused-access */
const unusedAccess: BrokerBindings["ACCESS_OAUTH"] = {
  token: () => Promise.reject(new Error("unused")),
};

/** @hime5 sundries.tools.github-token.test.expires-at */
const EXPIRES_AT = "2026-12-08T04:00:00Z";

const recording = (
  answer: (request: Request) => Answer,
): Readonly<{ tokens: GitHubTokens; seen: MutableRef.MutableRef<readonly Request[]> }> => {
  const seen = MutableRef.make<readonly Request[]>([]);
  return {
    seen,
    tokens: {
      token: (request): Promise<Answer> => {
        MutableRef.update(seen, Arr.append(request));
        return Promise.resolve(answer(request));
      },
    },
  };
};

const issuing = (request: Request): Answer => ({
  status: "ok",
  repository: request.repository,
  mode: request.mode,
  token: "ghs_fake",
  expiresAt: EXPIRES_AT,
});

const callWith = (tokens: GitHubTokens, input: unknown): ReturnType<typeof callTool> =>
  callTool({
    register: registerBrokerTools({
      ACCESS_OAUTH: unusedAccess,
      AGENT_GITHUB: tokens,
      CLAUDE_ROUTINE: unusedRoutine,
      TAILNET: unusedTailnet,
    }),
    name: "mint_github_token",
    arguments: input,
  });

it.effect("returns the minted token and asks for write when mode is left out", () =>
  Effect.gen(function* issued() {
    const { tokens, seen } = recording(issuing);
    const outcome = yield* callWith(tokens, { repository: "masseater.dev" });

    expect(outcome.isError).toBe(false);
    expect(outcome.text).toContain("ghs_fake");
    expect(outcome.text).toContain(EXPIRES_AT);
    expect(MutableRef.get(seen)).toStrictEqual([{ repository: "masseater.dev", mode: "write" }]);
  }),
);

it.effect("passes read through to the broker", () =>
  Effect.gen(function* read() {
    const { tokens, seen } = recording(issuing);
    const outcome = yield* callWith(tokens, { repository: "masseater.dev", mode: "read" });

    expect(outcome.isError).toBe(false);
    expect(MutableRef.get(seen)).toStrictEqual([{ repository: "masseater.dev", mode: "read" }]);
  }),
);

it.effect("reports a failed broker as a tool error", () =>
  Effect.gen(function* failed() {
    const { tokens } = recording(() => ({ status: "failed", message: "not accessible" }));
    const outcome = yield* callWith(tokens, { repository: "masseater.dev" });

    expect(outcome.isError).toBe(true);
    expect(outcome.text).toContain("not accessible");
  }),
);

it.effect(
  "refuses an owner-qualified, empty or unknown-mode request without calling the broker",
  () =>
    Effect.gen(function* invalid() {
      const { tokens, seen } = recording(issuing);
      const outcomes = yield* Effect.all(
        [
          callWith(tokens, { repository: "masseater/masseater.dev" }),
          callWith(tokens, { repository: "" }),
          callWith(tokens, { repository: "masseater.dev", mode: "admin" }),
        ],
        { concurrency: 1 },
      );
      const refused = pipe(
        outcomes,
        Arr.map(({ isError }) => isError),
      );

      expect(refused).toStrictEqual([true, true, true]);
      expect(MutableRef.get(seen)).toStrictEqual([]);
    }),
);

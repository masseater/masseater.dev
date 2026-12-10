import { toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import type { CallToolResult, ContentBlock, TextContent } from "@modelcontextprotocol/client";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";

import { PostsJson } from "#/search-posts/index.test.support.ts";

import { broker, networkAnswering } from "./search-tools.test.support.ts";
import { registerTools } from "./tools.ts";

/** @hime5 twilog-mcp.tools.search.test.support.twilog-mcp */
const TWILOG_MCP = "https://twilog-mcp.togetter.dev/mcp";

/** @hime5 twilog-mcp.tools.search.test.support.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 twilog-mcp.tools.search.test.support.self-of */
const SELF_OF: Readonly<Record<string, string>> = {
  "Bearer token-r_masseater": "r_masseater",
  "Bearer token-u1_mas": "u1_mas",
  "Bearer token-wrong": "r_masseater",
};

/** @hime5 twilog-mcp.mcp.tools.search.test.support.upstream-input */
const UpstreamInput = Schema.Struct({
  keyword: Schema.optionalKey(Schema.String),
  timeline_filter: Schema.optionalKey(Schema.String),
  page: Schema.optionalKey(Schema.Finite),
});

/**
 * @hime5 twilog-mcp.tools.search.test.support.received
 * @internal
 */
export const received: { current: readonly unknown[] } = { current: [] };

const postsBy = (self: string, keyword: string): Effect.Effect<string> =>
  Schema.encodeEffect(PostsJson)({
    logs: [
      {
        authorId: self,
        authorName: self,
        content: `${keyword} by ${self}`,
        contentUrl: `https://x.com/${self}/status/1`,
        images: [],
        createdAt: "2026-11-14T15:04:15.000000Z",
        type: 1,
        isSelf: true,
      },
      {
        authorId: "someone",
        authorName: "someone",
        content: "followed",
        contentUrl: "https://x.com/someone/status/2",
        images: [],
        createdAt: "2026-11-14T15:00:00.000000Z",
        type: 1,
        isSelf: false,
      },
    ],
    meta: { page: 1, maxPage: 3 },
  }).pipe(Effect.orDie);

const fakeTwilog = (self: string): McpServer => {
  const server = new McpServer({ name: "twilog", version: "0.0.0" });
  server.registerTool(
    "get_twitter_posts",
    {
      inputSchema: toolSchemaOf(UpstreamInput),
    },
    (input) => {
      received.current = [...received.current, input];
      return Effect.runPromise(
        postsBy(self, input.keyword ?? "").pipe(
          Effect.map((text) => ({ content: [{ type: "text" as const, text }] })),
        ),
      );
    },
  );
  return server;
};

const upstream = (request: Request): Promise<Response> => {
  const self = Option.fromNullishOr(SELF_OF[request.headers.get("authorization") ?? ""]);
  if (!Str.startsWith(TWILOG_MCP)(request.url) || Option.isNone(self)) {
    return Promise.resolve(new Response("Unauthorized", { status: UNAUTHORIZED }));
  }
  return Promise.resolve(createMcpHandler(() => fakeTwilog(self.value)).fetch(request));
};

/**
 * @hime5 twilog-mcp.tools.search.test.support.twilog
 * @internal
 */
export const twilog = networkAnswering(upstream);

/** @hime5 twilog-mcp.tools.search.test.support.optional-string */
const OptionalString = Schema.optionalKey(Schema.String);

/** @hime5 twilog-mcp.tools.search.test.support.posted */
const Posted = Schema.Struct({
  text: Schema.String,
  author: Schema.String,
  authorName: OptionalString,
  isSelf: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 twilog-mcp.tools.search.test.support.account-result */
const AccountResult = Schema.Struct({
  account: Schema.String,
  status: Schema.String,
  loginUrl: OptionalString,
  linkedTo: OptionalString,
  posts: Posted.pipe(Schema.Array, Schema.optionalKey),
});

/** @hime5 twilog-mcp.tools.search.test.support.result */
const Result = Schema.Struct({
  results: Schema.Array(AccountResult),
  nextCursor: OptionalString,
});

const isText = (block: ContentBlock): block is TextContent => block.type === "text";

/** @internal */
export const textOf = (content: readonly ContentBlock[]): string =>
  pipe(
    content,
    Arr.filter(isText),
    Arr.map((block) => block.text),
    Arr.join(""),
  );

/** @internal */
export const callSearch = (
  client: Client,
  args: Readonly<Record<string, unknown>>,
): Promise<CallToolResult> => client.callTool({ name: "search_posts", arguments: args });

/** @internal */
export const search = (
  args: Readonly<Record<string, unknown>>,
): Effect.Effect<typeof Result.Type> =>
  Effect.gen(function* searched() {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const server = registerTools(broker);
    const client = new Client({ name: "vitest", version: "0.0.0" });
    yield* Effect.promise(() => server.connect(serverSide));
    yield* Effect.promise(() => client.connect(clientSide));
    const called = yield* Effect.promise(() => callSearch(client, args));
    yield* Effect.promise(() => client.close());
    return yield* Schema.decodeEffect(Schema.fromJsonString(Result))(textOf(called.content)).pipe(
      Effect.orDie,
    );
  });

/** @internal */
export const statuses = (
  results: (typeof Result.Type)["results"],
): readonly (readonly string[])[] =>
  pipe(
    results,
    Arr.map((result) => [result.account, result.status]),
  );

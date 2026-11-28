import { expect, it } from "@effect/vitest";
import { toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import type { CallToolResult, ContentBlock, TextContent } from "@modelcontextprotocol/client";
import { McpServer, createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import { afterAll, afterEach, beforeAll } from "vite-plus/test";

import { PostsJson } from "#/features/search-posts/index.test.support.ts";

import { TOKENS, broker, networkAnswering, tokens } from "./search-tools.test.support.ts";
import { registerTools } from "./tools.ts";

const TWILOG_MCP = "https://twilog-mcp.togetter.dev/mcp";
const UNAUTHORIZED = 401;

const SELF_OF: Readonly<Record<string, string>> = {
  "Bearer token-r_masseater": "r_masseater",
  "Bearer token-u1_mas": "u1_mas",
  "Bearer token-wrong": "r_masseater",
};

const UpstreamInput = Schema.Struct({
  keyword: Schema.optionalKey(Schema.String),
  timeline_filter: Schema.optionalKey(Schema.String),
  page: Schema.optionalKey(Schema.Finite),
});

const received: { current: readonly unknown[] } = { current: [] };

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

const twilog = networkAnswering(upstream);

beforeAll(() => {
  twilog.listen({ onUnhandledFrame: "error" });
});

afterEach(() => {
  tokens.current = TOKENS;
  received.current = [];
});

afterAll(() => {
  twilog.close();
});

const OptionalString = Schema.optionalKey(Schema.String);

const Posted = Schema.Struct({
  text: Schema.String,
  author: Schema.String,
  authorName: OptionalString,
  isSelf: Schema.optionalKey(Schema.Boolean),
});

const AccountResult = Schema.Struct({
  account: Schema.String,
  status: Schema.String,
  loginUrl: OptionalString,
  linkedTo: OptionalString,
  posts: Posted.pipe(Schema.Array, Schema.optionalKey),
});

const Result = Schema.Struct({
  results: Schema.Array(AccountResult),
  nextCursor: OptionalString,
});

const isText = (block: ContentBlock): block is TextContent => block.type === "text";

const textOf = (content: readonly ContentBlock[]): string =>
  pipe(
    content,
    Arr.filter(isText),
    Arr.map((block) => block.text),
    Arr.join(""),
  );

const callSearch = (
  client: Client,
  args: Readonly<Record<string, unknown>>,
): Promise<CallToolResult> => client.callTool({ name: "search_posts", arguments: args });

const search = (args: Readonly<Record<string, unknown>>): Effect.Effect<typeof Result.Type> =>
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

const statuses = (results: (typeof Result.Type)["results"]): readonly (readonly string[])[] =>
  pipe(
    results,
    Arr.map((result) => [result.account, result.status]),
  );

it.effect(
  "アカウントを省くと全アカウントを検索し、ログインの要るアカウントには loginUrl を返す",
  () =>
    Effect.gen(function* everyAccount() {
      const { results } = yield* search({ keyword: "AI" });
      expect(results).toStrictEqual([
        {
          account: "r_masseater",
          status: "ok",
          posts: [
            { text: "AI by r_masseater", author: "r_masseater" },
            { text: "followed", author: "someone" },
          ],
        },
        {
          account: "u1_mas",
          status: "login",
          loginUrl: "https://credentials.masseater.dev/access-oauth/login?site=twilog%2Fu1_mas",
        },
      ]);
    }),
);

it.effect("各アカウントのトークンで twilog-mcp を呼び、引数を upstream の名前に直して渡す", () =>
  Effect.gen(function* bothAccounts() {
    tokens.current = {
      ...TOKENS,
      "twilog/u1_mas": {
        status: "ok",
        site: "twilog/u1_mas",
        accessToken: "token-u1_mas",
        expiresAt: "2099-01-01T00:00:00.000Z",
      },
    };
    const { results } = yield* search({ keyword: "AI", timeline: "likes" });
    expect(statuses(results)).toStrictEqual([
      ["r_masseater", "ok"],
      ["u1_mas", "ok"],
    ]);
    expect(received.current).toStrictEqual([
      { keyword: "AI", timeline_filter: "likes", page: 1 },
      { keyword: "AI", timeline_filter: "likes", page: 1 },
    ]);
  }),
);

it.effect("指定したアカウントだけを検索する", () =>
  Effect.gen(function* oneAccount() {
    const { results } = yield* search({ accounts: ["r_masseater"] });
    expect(statuses(results)).toStrictEqual([["r_masseater", "ok"]]);
  }),
);

it.effect("別のアカウントでログインしたトークンは wrong_account として使わない", () =>
  Effect.gen(function* wrongAccount() {
    tokens.current = {
      ...TOKENS,
      "twilog/u1_mas": {
        status: "ok",
        site: "twilog/u1_mas",
        accessToken: "token-wrong",
        expiresAt: "2099-01-01T00:00:00.000Z",
      },
    };
    const { results } = yield* search({ accounts: ["u1_mas"] });
    expect(results).toStrictEqual([
      { account: "u1_mas", status: "wrong_account", linkedTo: "r_masseater" },
    ]);
  }),
);

it.effect(
  "twilog-mcp がトークンを断ったアカウントは failed として返し、ほかのアカウントは返す",
  () =>
    Effect.gen(function* rejected() {
      tokens.current = {
        ...TOKENS,
        "twilog/u1_mas": {
          status: "ok",
          site: "twilog/u1_mas",
          accessToken: "token-revoked",
          expiresAt: "2099-01-01T00:00:00.000Z",
        },
      };
      const { results } = yield* search({});
      expect(statuses(results)).toStrictEqual([
        ["r_masseater", "ok"],
        ["u1_mas", "failed"],
      ]);
    }),
);

it.effect("limit 件ずつ返し、nextCursor を cursor に渡すと続きから読む", () =>
  Effect.gen(function* paged() {
    const request = { accounts: ["r_masseater"], keyword: "AI", limit: 1 };
    const first = yield* search(request);
    expect(first.results).toMatchObject([{ posts: [{ text: "AI by r_masseater" }] }]);
    const second = yield* search({ ...request, cursor: first.nextCursor });
    expect(second.results).toMatchObject([{ posts: [{ text: "followed" }] }]);
    const third = yield* search({ ...request, cursor: second.nextCursor });
    expect(third.results).toMatchObject([{ posts: [{ text: "AI by r_masseater" }] }]);
    expect(received.current).toMatchObject([{ page: 1 }, { page: 1 }, { page: 2 }]);
  }),
);

it.effect("最後のページまで読むと nextCursor を返さない", () =>
  Effect.gen(function* finished() {
    const request = { accounts: ["r_masseater"], keyword: "AI" };
    const first = yield* search(request);
    const second = yield* search({ ...request, cursor: first.nextCursor });
    const last = yield* search({ ...request, cursor: second.nextCursor });
    expect(last.nextCursor).toBeUndefined();
    expect(received.current).toMatchObject([{ page: 1 }, { page: 2 }, { page: 3 }]);
  }),
);

it.effect("detail を full にすると作者の名前と自分の投稿かどうかも返す", () =>
  Effect.gen(function* detailed() {
    const { results } = yield* search({ accounts: ["r_masseater"], detail: "full" });
    expect(results).toMatchObject([
      { posts: [{ authorName: "r_masseater", isSelf: true }, { isSelf: false }] },
    ]);
  }),
);

it.effect("読めない cursor は失敗にして、やり直し方を返す", () =>
  Effect.gen(function* rejectedCursor() {
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "vitest", version: "0.0.0" });
    yield* Effect.promise(() => registerTools(broker).connect(serverSide));
    yield* Effect.promise(() => client.connect(clientSide));
    const called = yield* Effect.promise(() => callSearch(client, { cursor: "not-a-cursor" }));
    yield* Effect.promise(() => client.close());
    expect(called.isError).toBe(true);
    expect(textOf(called.content)).toContain("omit it to start from the first posts");
  }),
);

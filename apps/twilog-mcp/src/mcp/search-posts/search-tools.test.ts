import { expect, it } from "@effect/vitest";
import { toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import type { CallToolResult, ContentBlock, TextContent } from "@modelcontextprotocol/client";
import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { Effect, Schema, pipe, Array as Arr, Option, String as Str } from "effect";
import { http } from "msw/http";
import type { SetupServer } from "msw/node";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll } from "vite-plus/test";

import { registerSearchTools } from "./search-tools.ts";
import type { TokenBroker } from "./search-tools.ts";
import { PostsJson } from "./twilog-posts.ts";

/** @hime5 twilog-mcp.search-tools.test.tokens */
const TOKENS: Readonly<Record<string, Awaited<ReturnType<TokenBroker["token"]>>>> = {
  "twilog/r_masseater": {
    status: "ok",
    site: "twilog/r_masseater",
    accessToken: "token-r_masseater",
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
  "twilog/u1_mas": {
    status: "login",
    site: "twilog/u1_mas",
    loginUrl: "https://credentials.masseater.dev/access-oauth/login?site=twilog%2Fu1_mas",
  },
};

/** @hime5 twilog-mcp.search-tools.test.current-tokens */
const tokens = { current: TOKENS };

/** @hime5 twilog-mcp.search-tools.test.broker */
const broker: TokenBroker = {
  token: (site) =>
    Promise.resolve(tokens.current[site] ?? { status: "failed", site, message: "unknown target" }),
};

/** @hime5 twilog-mcp.search-tools.test.empty-body-bytes */
const EMPTY_BODY_BYTES = 0;

const workerRequestOf = (
  request: Pick<globalThis.Request, "url" | "method" | "headers" | "arrayBuffer">,
  body: ArrayBuffer,
): Request =>
  new Request(request.url, {
    method: request.method,
    headers: [...request.headers],
    body: Option.getOrNull(
      Option.liftPredicate(body, (bytes) => bytes.byteLength > EMPTY_BODY_BYTES),
    ),
  });

const answering =
  (answer: (request: Request) => Promise<Response>) =>
  (
    request: Pick<globalThis.Request, "url" | "method" | "headers" | "arrayBuffer">,
  ): Promise<Response> =>
    Effect.runPromise(
      Effect.promise(() => request.arrayBuffer()).pipe(
        Effect.map((body) => workerRequestOf(request, body)),
        Effect.flatMap((worker) => Effect.promise(() => answer(worker))),
      ),
    );

const networkAnswering = (answer: (request: Request) => Promise<Response>): SetupServer =>
  setupServer(http.all("*", ({ request }) => answering(answer)(request)));

const callSearch = (
  client: Client,
  args: Readonly<Record<string, unknown>>,
): Promise<CallToolResult> => client.callTool({ name: "search_posts", arguments: args });

/** @hime5 twilog-mcp.search-tools.test.received */
const received: { current: readonly unknown[] } = { current: [] };

/** @hime5 twilog-mcp.search-tools.test.optional-string */
const OptionalString = Schema.optionalKey(Schema.String);

/** @hime5 twilog-mcp.search-tools.test.posted */
const Posted = Schema.Struct({
  text: Schema.String,
  author: Schema.String,
  authorName: OptionalString,
  isSelf: Schema.optionalKey(Schema.Boolean),
});

/** @hime5 twilog-mcp.search-tools.test.account-result */
const AccountResult = Schema.Struct({
  account: Schema.String,
  status: Schema.String,
  loginUrl: OptionalString,
  linkedTo: OptionalString,
  posts: Posted.pipe(Schema.Array, Schema.optionalKey),
});

/** @hime5 twilog-mcp.search-tools.test.search-result */
const SearchResult = Schema.Struct({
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

const search = Effect.fn(function* search(
  args: Readonly<Record<string, unknown>>,
): Effect.fn.Return<typeof SearchResult.Type> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const server = registerSearchTools(broker)(
    new McpServer({ name: "twilog-mcp", version: "0.0.0" }),
  );
  const client = new Client({ name: "vitest", version: "0.0.0" });
  yield* Effect.promise(() => server.connect(serverSide));
  yield* Effect.promise(() => client.connect(clientSide));
  const called = yield* Effect.promise(() => callSearch(client, args));
  yield* Effect.promise(() => client.close());
  return yield* Schema.decodeEffect(Schema.fromJsonString(SearchResult))(
    textOf(called.content),
  ).pipe(Effect.orDie);
});

const statuses = (results: (typeof SearchResult.Type)["results"]): readonly (readonly string[])[] =>
  pipe(
    results,
    Arr.map((result) => [result.account, result.status]),
  );

/** @hime5 twilog-mcp.search-tools.test.self-of */
const SELF_OF: Readonly<Record<string, string>> = {
  "Bearer token-r_masseater": "r_masseater",
  "Bearer token-u1_mas": "u1_mas",
  "Bearer token-wrong": "r_masseater",
};

/** @hime5 twilog-mcp.search-tools.test.twilog-mcp */
const TWILOG_MCP = "https://twilog-mcp.togetter.dev/mcp";

/** @hime5 twilog-mcp.search-tools.test.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 twilog-mcp.search-tools.test.upstream-input */
const UpstreamInput = Schema.Struct({
  keyword: Schema.optionalKey(Schema.String),
  timeline_filter: Schema.optionalKey(Schema.String),
  page: Schema.optionalKey(Schema.Finite),
});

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

/** @hime5 twilog-mcp.search-tools.test.twilog */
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
    yield* Effect.promise(() =>
      registerSearchTools(broker)(new McpServer({ name: "twilog-mcp", version: "0.0.0" })).connect(
        serverSide,
      ),
    );
    yield* Effect.promise(() => client.connect(clientSide));
    const called = yield* Effect.promise(() => callSearch(client, { cursor: "not-a-cursor" }));
    yield* Effect.promise(() => client.close());

    expect(called.isError).toBe(true);
    expect(textOf(called.content)).toContain("omit it to start from the first posts");
  }),
);

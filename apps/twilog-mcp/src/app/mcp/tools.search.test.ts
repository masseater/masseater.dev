import { expect, it } from "@effect/vitest";
import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { Effect } from "effect";
import { afterAll, afterEach, beforeAll } from "vite-plus/test";

import { TOKENS, broker, tokens } from "./search-tools.test.support.ts";
import {
  callSearch,
  received,
  search,
  statuses,
  textOf,
  twilog,
} from "./tools.search.test.support.ts";
import { registerTools } from "./tools.ts";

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
    yield* Effect.promise(() => registerTools(broker).connect(serverSide));
    yield* Effect.promise(() => client.connect(clientSide));
    const called = yield* Effect.promise(() => callSearch(client, { cursor: "not-a-cursor" }));
    yield* Effect.promise(() => client.close());

    expect(called.isError).toBe(true);
    expect(textOf(called.content)).toContain("omit it to start from the first posts");
  }),
);

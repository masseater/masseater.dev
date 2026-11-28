import { afterAll, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { asTokenHolder } from "#/entities/api-token/index.server.ts";
import { mintToken } from "#/features/issue-tokens/index.test.support.ts";
import type { TokenScope } from "#/shared/db/index.ts";

import { closeDatabase, gate, provided, resetDatabase, sql } from "./upload.test.support.ts";

afterAll(() => Effect.runPromise(closeDatabase));

const OK = 200;
const FORBIDDEN = 403;
const UNAUTHORIZED = 401;

const served =
  (scope: TokenScope) =>
  (token: string): Promise<Response> =>
    asTokenHolder(gate)({
      request: new Request("https://watashi.masseater.dev/mcp"),
      scope,
      handle: () => Effect.succeed(new Response("served")),
    })(token);

const statusOf = (scope: TokenScope, token: string): Effect.Effect<number> =>
  Effect.promise(() => served(scope)(token)).pipe(Effect.map((response) => response.status));

const issued = (scope: TokenScope): ReturnType<typeof mintToken> =>
  resetDatabase.pipe(Effect.andThen(mintToken({ scope, label: "test" })), Effect.orDie);

it.effect("mcp:read のトークンは発行直後なら通す", () =>
  provided(
    Effect.gen(function* servesFreshToken() {
      const { token } = yield* issued("mcp:read");
      const status = yield* statusOf("mcp:read", token);
      expect(status).toBe(OK);
    }),
  ),
);

it.effect("mcp:read のトークンは 1 時間を過ぎたら 401 で断る", () =>
  provided(
    Effect.gen(function* refusesStaleToken() {
      const { token } = yield* issued("mcp:read");
      yield* sql("UPDATE api_token SET created_at = '2020-01-01T00:00:00.000Z'");
      const status = yield* statusOf("mcp:read", token);
      expect(status).toBe(UNAUTHORIZED);
    }),
  ),
);

it.effect("書き込みのトークンは MCP の読み取りに使えない", () =>
  provided(
    Effect.gen(function* refusesWriteToken() {
      const { token } = yield* issued("memory:write");
      const status = yield* statusOf("mcp:read", token);
      expect(status).toBe(FORBIDDEN);
    }),
  ),
);

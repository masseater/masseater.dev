import { Effect, Layer, Option } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { expect, test } from "vite-plus/test";

import { readUsage } from "./read-usage.ts";

/** @hime5 repositories.read-usage.test.headers */
const HEADERS = {
  "anthropic-ratelimit-unified-5h-utilization": "0.25",
  "anthropic-ratelimit-unified-5h-reset": "1767261600",
  "anthropic-ratelimit-unified-7d-utilization": "1",
  "anthropic-ratelimit-unified-7d-reset": "1767600000",
} as const;

/** @hime5 repositories.read-usage.test.statuses */
const STATUSES = { ok: 200, unauthorized: 401, limited: 429 } as const;

/** @hime5 repositories.read-usage.test.unread */
const UNREAD = { fiveHour: Option.none(), sevenDay: Option.none() } as const;

const answering = (
  status: number,
  headers: Readonly<Record<string, string>>,
): Layer.Layer<HttpClient.HttpClient> =>
  Layer.succeed(
    HttpClient.HttpClient,
    HttpClient.make((request) =>
      Effect.succeed(
        HttpClientResponse.fromWeb(
          request,
          new Response("{}", { status, headers: { ...headers } }),
        ),
      ),
    ),
  );

const readWith = (
  status: number,
  headers: Readonly<Record<string, string>>,
): Promise<Effect.Success<ReturnType<typeof readUsage>>> =>
  readUsage("test-token").pipe(Effect.provide(answering(status, headers)), Effect.runPromise);

test("上限で断られた応答からも 5 時間枠と週の枠を読む", () =>
  expect(readWith(STATUSES.limited, HEADERS)).resolves.toStrictEqual({
    isRefused: false,
    windows: {
      fiveHour: Option.some({ used: 0.25, resetsAt: 1_767_261_600_000 }),
      sevenDay: Option.some({ used: 1, resetsAt: 1_767_600_000_000 }),
    },
  }));

test("使用率の無い応答は、読めないとする", () =>
  expect(readWith(STATUSES.ok, {})).resolves.toStrictEqual({ isRefused: false, windows: UNREAD }));

test("トークンを断られたら、断られたと返す", () =>
  expect(readWith(STATUSES.unauthorized, {})).resolves.toStrictEqual({
    isRefused: true,
    windows: UNREAD,
  }));

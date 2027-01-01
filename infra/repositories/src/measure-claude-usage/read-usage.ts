import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import { HttpClient, HttpClientRequest } from "effect/http";
import type { HttpClientResponse } from "effect/http";

import type { Windows } from "./reading.ts";

/** @hime5 repositories.read-usage.url */
const URL = "https://api.anthropic.com/v1/messages";

/** @hime5 repositories.read-usage.headers */
const HEADERS = {
  "anthropic-version": "2023-06-01",
  "user-agent": "masseater-dev-credential-broker",
} as const;

/** @hime5 repositories.read-usage.question */
const QUESTION = {
  model: "claude-haiku-5-5",
  max_tokens: 1,
  messages: [{ role: "user", content: "OK" }],
} as const;

/** @hime5 repositories.read-usage.refusals */
const REFUSALS = { badRequest: 400, unauthorized: 401, forbidden: 403 } as const;

/** @hime5 repositories.read-usage.milliseconds */
const MILLISECONDS = 1000;

/** @hime5 repositories.read-usage.limit */
const LIMIT = "10 seconds";

/** @hime5 repositories.read-usage.unread */
const UNREAD: typeof Windows.Type = { fiveHour: Option.none(), sevenDay: Option.none() };

/** @hime5 repositories.read-usage.usage-read */
type UsageRead = Readonly<{ isRefused: boolean; windows: typeof Windows.Type }>;

type ResponseHeaders = HttpClientResponse.HttpClientResponse["headers"];

const numberIn = (headers: ResponseHeaders, name: string): Option.Option<number> =>
  pipe(
    Option.fromNullishOr(headers[`anthropic-ratelimit-unified-${name}`]),
    Option.map(Number),
    Option.filter(Number.isFinite),
  );

const windowIn = (headers: ResponseHeaders, name: "5h" | "7d"): (typeof Windows.Type)["fiveHour"] =>
  pipe(
    Option.all({
      used: numberIn(headers, `${name}-utilization`),
      reset: numberIn(headers, `${name}-reset`),
    }),
    Option.map(({ used, reset }) => ({ used, resetsAt: reset * MILLISECONDS })),
  );

/** @internal */
export const readUsage = (token: string): Effect.Effect<UsageRead, never, HttpClient.HttpClient> =>
  HttpClientRequest.post(URL).pipe(
    HttpClientRequest.bearerToken(token),
    HttpClientRequest.setHeaders(HEADERS),
    HttpClientRequest.bodyJson(QUESTION),
    Effect.flatMap((request) => HttpClient.execute(request)),
    Effect.timeout(LIMIT),
    Effect.map(({ status, headers }) => ({
      status,
      isRefused: pipe(Rec.values(REFUSALS), Arr.contains(status)),
      windows: { fiveHour: windowIn(headers, "5h"), sevenDay: windowIn(headers, "7d") },
    })),
    Effect.tap(({ status, windows }) =>
      Effect.logInfo("claude_usage.read").pipe(
        Effect.annotateLogs({
          status,
          fiveHour: Option.isSome(windows.fiveHour),
          sevenDay: Option.isSome(windows.sevenDay),
        }),
      ),
    ),
    Effect.map(({ isRefused, windows }) => ({ isRefused, windows })),
    Effect.catchCause((cause) =>
      Effect.logWarning("claude_usage.failed", cause).pipe(
        Effect.as({ isRefused: false, windows: UNREAD }),
      ),
    ),
  );

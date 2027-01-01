import { Array as Arr, Effect, Option, Schema } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { Rejected, TASK_GRANT_KEY, grantKeys, postRoute, verify } from "#/credential/index.ts";
import { ReadingJson, UsageTokensJson } from "#/measure-claude-usage/index.ts";
import { readUsageTokens, recordUsage } from "#/run-claude-routine/model/index.ts";
import type { Desk } from "#/run-claude-routine/model/index.ts";

import { runSending } from "./run-sending.ts";

/** @hime5 repositories.usage-route.paths */
const PATHS = { usage: "/claude/usage", tokens: "/claude/usage-tokens" } as const;

/** @hime5 repositories.usage-route.statuses */
const STATUSES = { recorded: 200, unknown: 404 } as const;

/** @hime5 repositories.usage-route.input */
type UsageRoute = Readonly<{ request: Request; env: AppStoreEnv; desk: Desk }>;

const admit = Effect.fn(function* admit({ request, env }: UsageRoute) {
  const claims = yield* verify({ request, env });
  if (!Arr.contains(grantKeys(claims), TASK_GRANT_KEY)) {
    return yield* Rejected.make({ reason: `no usage grant for ${claims.repository}` });
  }
  return claims;
});

const recorded = Effect.fn(function* recorded(input: UsageRoute) {
  yield* admit(input);
  const body = yield* Effect.promise(() => input.request.text());
  const reading = yield* Schema.decodeEffect(ReadingJson)(body);
  const isKnown = yield* Effect.promise(() => runSending(recordUsage(input.desk, reading)));
  if (isKnown) {
    return new Response("", { status: STATUSES.recorded });
  }
  return new Response("", { status: STATUSES.unknown });
});

const handed = Effect.fn(function* handed(input: UsageRoute) {
  yield* admit(input);
  const tokens = yield* readUsageTokens(input.env);
  const body = yield* Schema.encodeEffect(UsageTokensJson)(tokens);
  return new Response(body, { headers: { "cache-control": "no-store" } });
});

export const usageRoute = (input: UsageRoute): Option.Option<Effect.Effect<Response>> =>
  Option.orElse(
    postRoute({
      request: input.request,
      path: PATHS.usage,
      name: "claude_usage",
      handle: () => recorded(input),
    }),
    () =>
      postRoute({
        request: input.request,
        path: PATHS.tokens,
        name: "claude_usage_tokens",
        handle: () => handed(input),
      }),
  );

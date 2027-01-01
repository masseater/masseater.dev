import { Array as Arr, Effect, Schema } from "effect";
import type { Option } from "effect";

import type { AppStoreEnv } from "#/api/index.ts";
import { Rejected, USAGE_GRANT_KEY, grantKeys, postRoute, verify } from "#/credential/index.ts";
import { ReadingJson } from "#/measure-claude-usage/index.ts";
import { recordUsage } from "#/run-claude-routine/model/index.ts";
import type { Desk } from "#/run-claude-routine/model/index.ts";

import { runSending } from "./run-sending.ts";

/** @hime5 repositories.usage-route.path */
const USAGE_PATH = "/claude/usage";

/** @hime5 repositories.usage-route.statuses */
const STATUSES = { recorded: 200, unknown: 404 } as const;

/** @hime5 repositories.usage-route.input */
type UsageRoute = Readonly<{ request: Request; env: AppStoreEnv; desk: Desk }>;

const recorded = Effect.fn(function* recorded({ request, env, desk }: UsageRoute) {
  const claims = yield* verify({ request, env });
  if (!Arr.contains(grantKeys(claims), USAGE_GRANT_KEY)) {
    return yield* Rejected.make({ reason: `no usage grant for ${claims.repository}` });
  }
  const body = yield* Effect.promise(() => request.text());
  const reading = yield* Schema.decodeEffect(ReadingJson)(body);
  const isKnown = yield* Effect.promise(() => runSending(recordUsage(desk, reading)));
  if (isKnown) {
    return new Response("", { status: STATUSES.recorded });
  }
  return new Response("", { status: STATUSES.unknown });
});

export const usageRoute = (input: UsageRoute): Option.Option<Effect.Effect<Response>> =>
  postRoute({
    request: input.request,
    path: USAGE_PATH,
    name: "claude_usage",
    handle: () => recorded(input),
  });

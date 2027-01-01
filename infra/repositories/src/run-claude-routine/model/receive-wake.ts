import { readNotice } from "@r_masseater/holon/notice";
import { Array as Arr, Effect, Record as Rec } from "effect";
import { Webhook } from "standardwebhooks";

import { Rejected } from "#/credential/index.ts";

import type { FireOutcome } from "./claude-routine.ts";

/** @hime5 repositories.receive-wake.claude */
const CLAUDE = "claude";

/** @hime5 repositories.receive-wake.statuses */
const STATUSES = { accepted: 202, unavailable: 503 } as const;

/** @hime5 repositories.receive-wake.wake */
export type Wake = Readonly<{
  request: Request;
  secret: string;
  fire: Effect.Effect<FireOutcome>;
}>;

const signedBody = Effect.fn(function* signedBody({ request, secret }: Wake) {
  const body = yield* Effect.promise(() => request.text());
  const headers = Rec.fromEntries(request.headers);
  yield* Effect.try({
    try: () => new Webhook(secret, { format: "raw" }).verify(body, headers),
    catch: () => Rejected.make({ reason: "the wake notice has no valid signature" }),
  });
  return body;
});

const statusOf = Effect.fn(function* statusOf(wake: Wake) {
  const body = yield* signedBody(wake);
  const { notify } = yield* readNotice(body).pipe(Effect.orDie);
  if (!Arr.contains(notify, CLAUDE)) {
    return STATUSES.accepted;
  }
  const outcome = yield* wake.fire;
  if (outcome === "missing") {
    return STATUSES.unavailable;
  }
  return STATUSES.accepted;
});

export const receiveWake = (wake: Wake): Effect.Effect<Response, Rejected> =>
  statusOf(wake).pipe(Effect.map((status) => new Response("", { status })));

import { Clock, DateTime, Effect, Number as Num, Ref, Schema } from "effect";
import { Webhook } from "standardwebhooks";
import { expect, test } from "vite-plus/test";

import type { FireOutcome } from "./claude-routine.ts";
import { receiveWake } from "./receive-wake.ts";

/** @hime5 repositories.receive-wake.test.phrase */
const PHRASE = "a phrase of the test";

/** @hime5 repositories.receive-wake.test.id */
const ID = "msg_1";

/** @hime5 repositories.receive-wake.test.statuses */
const STATUSES = { accepted: 202, unavailable: 503 } as const;

/** @hime5 repositories.receive-wake.test.times */
const TIMES = { never: 0, once: 1 } as const;

/** @hime5 repositories.receive-wake.test.milliseconds */
const MILLISECONDS = 1000;

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

const signed = Effect.fn(function* signed(notify: readonly string[], phrase: string) {
  const body = yield* encodeJson({ id: ID, notify, project: "chan_1" });
  const now = yield* Clock.currentTimeMillis;
  const sentAt = DateTime.toDate(DateTime.makeUnsafe(now));
  const headers = {
    "webhook-id": ID,
    "webhook-timestamp": `${Math.floor(now / MILLISECONDS)}`,
    "webhook-signature": new Webhook(phrase, { format: "raw" }).sign(ID, sentAt, body),
  };
  return new Request("https://credentials.masseater.dev/holon/wake", {
    method: "POST",
    headers,
    body,
  });
});

const received = Effect.fn(function* received({
  notify,
  phrase = PHRASE,
  outcome = "fired",
}: Readonly<{ notify: readonly string[]; phrase?: string; outcome?: FireOutcome }>) {
  const fired = yield* Ref.make<number>(TIMES.never);
  const fire = Ref.update(fired, Num.increment).pipe(Effect.as(outcome));
  const request = yield* signed(notify, phrase);
  const { status } = yield* receiveWake({ request, secret: PHRASE, fire });
  return { status, fired: yield* Ref.get(fired) };
});

test("claude 宛ての通知でルーティンを 1 回起こす", () =>
  expect(Effect.runPromise(received({ notify: ["muse", "claude"] }))).resolves.toStrictEqual({
    status: STATUSES.accepted,
    fired: TIMES.once,
  }));

test("ほかの相手だけの通知では起こさない", () =>
  expect(Effect.runPromise(received({ notify: ["muse"] }))).resolves.toStrictEqual({
    status: STATUSES.accepted,
    fired: TIMES.never,
  }));

test("署名が合わない通知は断る", () =>
  expect(
    Effect.runPromise(received({ notify: ["claude"], phrase: "another phrase" })),
  ).rejects.toMatchObject({ reason: "the wake notice has no valid signature" }));

test("受け口が 1 つも無ければ、送り直しを受けられるように失敗を返す", () =>
  expect(
    Effect.runPromise(received({ notify: ["claude"], outcome: "missing" })),
  ).resolves.toStrictEqual({ status: STATUSES.unavailable, fired: TIMES.once }));

test("全部の受け口が休んでいるときは、預かって受け付ける", () =>
  expect(
    Effect.runPromise(received({ notify: ["claude"], outcome: "held" })),
  ).resolves.toStrictEqual({ status: STATUSES.accepted, fired: TIMES.once }));

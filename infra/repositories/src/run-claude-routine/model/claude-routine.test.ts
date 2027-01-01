import { Array as Arr, Effect, Layer, Option, Predicate, Ref, String as Str, pipe } from "effect";
import { Hex } from "effect/encoding";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import type { AppStoreEnv } from "#/api/index.ts";

import { answerRoutine, fireRoutine, resumeWake } from "./claude-routine.ts";
import { registerRoutine } from "./routine-store.ts";

/** @hime5 repositories.claude-routine.test.key-bytes */
const KEY_BYTES = 32;

const randomKey = (): string => Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

/** @hime5 repositories.claude-routine.test.row */
const ROW = "claude_routine:first";

/** @hime5 repositories.claude-routine.test.trigger */
const TRIGGER = "trig_01TestRoutine";

/** @hime5 repositories.claude-routine.test.token */
const TOKEN = `sk-ant-oat01-${randomKey()}`;

/** @hime5 repositories.claude-routine.test.fire-url */
const FIRE_URL = `https://api.anthropic.com/v1/claude_code/routines/${TRIGGER}/fire`;

/** @hime5 repositories.claude-routine.test.ok */
const OK = 200;

/** @hime5 repositories.claude-routine.test.limited */
const LIMITED = 429;

/** @hime5 repositories.claude-routine.test.retry-after */
const RETRY_AFTER = "7200";

/** @hime5 repositories.claude-routine.test.accounts */
const ACCOUNTS = { first: "first", second: "second" } as const;

/** @hime5 repositories.claude-routine.test.rounds */
const ROUNDS = 100;

/** @hime5 repositories.claude-routine.test.fires */
const FIRES = 6;

/** @hime5 repositories.claude-routine.test.second-trigger */
const SECOND_TRIGGER = "trig_02TestRoutine";

/** @hime5 repositories.claude-routine.test.sent */
type Sent = Readonly<{
  url: string;
  authorization: string;
  version: string;
  carriesText: boolean;
}>;

/** @hime5 repositories.claude-routine.test.request-text */
const REQUEST_TEXT = "記事を直して";

/** @hime5 repositories.claude-routine.test.decoder */
const decoder = new TextDecoder();

const carriesText = (request: HttpClientRequest.HttpClientRequest): boolean =>
  pipe(
    request.body,
    Option.liftPredicate(Predicate.hasProperty("body")),
    Option.map(({ body }) => body),
    Option.filter(Predicate.isUint8Array),
    Option.exists((bytes) => Str.includes(REQUEST_TEXT)(decoder.decode(bytes))),
  );

const sentOf = (request: HttpClientRequest.HttpClientRequest): Sent => ({
  url: request.url,
  authorization: request.headers["authorization"] ?? "",
  version: request.headers["anthropic-version"] ?? "",
  carriesText: carriesText(request),
});

/** @hime5 repositories.claude-routine.test.statuses */
type Statuses = Readonly<Record<string, number>>;

/** @hime5 repositories.claude-routine.test.recorder */
type Recorder = Readonly<{
  layer: Layer.Layer<HttpClient.HttpClient>;
  sent: Ref.Ref<Sent[]>;
  statuses: Ref.Ref<Statuses>;
}>;

const triggerOf = ({ url }: Readonly<{ url: string }>): string =>
  Option.getOrElse(
    Arr.findFirst([TRIGGER, SECOND_TRIGGER], (trigger) => Str.includes(trigger)(url)),
    () => "",
  );

const recording = Effect.fn(function* recording(initial: Statuses = {}) {
  const sent = yield* Ref.make<Sent[]>([]);
  const statuses = yield* Ref.make<Statuses>(initial);
  const client = HttpClient.make((request) =>
    Effect.gen(function* respond() {
      yield* Ref.update(sent, Arr.append(sentOf(request)));
      const known = yield* Ref.get(statuses);
      const status = known[triggerOf(request)] ?? OK;
      return HttpClientResponse.fromWeb(
        request,
        new Response("{}", { status, headers: { "retry-after": RETRY_AFTER } }),
      );
    }),
  );
  return {
    layer: Layer.succeed(HttpClient.HttpClient, client),
    sent,
    statuses,
  } satisfies Recorder;
});

const triggersOf = ({ sent }: Recorder): Effect.Effect<readonly string[]> =>
  Ref.get(sent).pipe(Effect.map(Arr.map(triggerOf)));

const registerBoth = (env: AppStoreEnv): Effect.Effect<readonly boolean[]> =>
  Effect.forEach(
    [
      { account: ACCOUNTS.first, triggerId: TRIGGER, token: TOKEN },
      { account: ACCOUNTS.second, triggerId: SECOND_TRIGGER, token: TOKEN },
    ],
    (routine) => registerRoutine({ env, routine }),
    { concurrency: 1 },
  );

const timed = <Value>(effect: Effect.Effect<Value>): Promise<Value> =>
  Effect.runPromise(effect.pipe(Effect.provide(TestClock.layer())));

test("登録したルーティンを封をして置き、押すと API に Bearer で本文なしの起動を送る", ({
  appStore,
}) =>
  timed(
    Effect.gen(function* registerAndFire() {
      const { env, rows } = appStore();
      const registered = yield* registerRoutine({
        env,
        routine: { account: ACCOUNTS.first, triggerId: TRIGGER, token: TOKEN },
      });
      const recorder = yield* recording();
      const outcome = yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      const requests = yield* Ref.get(recorder.sent);

      expect(registered).toBe(true);
      expect(Option.exists(rows.get(ROW), (stored) => !Str.includes(TOKEN)(stored))).toBe(true);
      expect(outcome).toBe("fired");
      expect(requests).toStrictEqual([
        {
          url: FIRE_URL,
          authorization: `Bearer ${TOKEN}`,
          version: "2023-06-01",
          carriesText: false,
        },
      ]);
    }),
  ));

test("形の違うトークンは登録しない", ({ appStore }) =>
  timed(
    Effect.gen(function* rejectMalformed() {
      const { env, rows } = appStore();
      const registered = yield* registerRoutine({
        env,
        routine: { account: ACCOUNTS.first, triggerId: TRIGGER, token: "not-a-token" },
      });

      expect(registered).toBe(false);
      expect(Option.isNone(rows.get(ROW))).toBe(true);
    }),
  ));

test("未登録なら送らずに missing を返す", ({ appStore }) =>
  timed(
    Effect.gen(function* missing() {
      const { env } = appStore();
      const recorder = yield* recording();
      const outcome = yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      const requests = yield* Ref.get(recorder.sent);

      expect(outcome).toBe("missing");
      expect(requests).toStrictEqual([]);
    }),
  ));

test("通知 1 件につき 1 つのアカウントだけを、順に起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* rotate() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording();
      const firing = fireRoutine(env).pipe(Effect.provide(recorder.layer));
      yield* TestClock.adjust("1 minute");
      yield* firing;
      yield* TestClock.adjust("1 minute");
      yield* firing;
      const triggers = yield* triggersOf(recorder);

      expect(triggers).toStrictEqual([TRIGGER, SECOND_TRIGGER]);
    }),
  ));

test("上限のアカウントは Retry-After まで休ませ、もう一方を起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* skipLimited() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording({ [TRIGGER]: LIMITED });
      const firing = fireRoutine(env).pipe(Effect.provide(recorder.layer));
      yield* firing;
      yield* TestClock.adjust("1 hour");
      yield* firing;
      yield* Ref.set(recorder.statuses, {});
      yield* TestClock.adjust("1 hour");
      yield* firing;
      const triggers = yield* triggersOf(recorder);

      expect(triggers).toStrictEqual([TRIGGER, SECOND_TRIGGER, SECOND_TRIGGER, TRIGGER]);
    }),
  ));

test("全部が上限なら預かり、枠が戻ったら起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* holdAndResume() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording({ [TRIGGER]: LIMITED, [SECOND_TRIGGER]: LIMITED });
      const outcome = yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      const resuming = resumeWake(env).pipe(Effect.provide(recorder.layer));
      yield* Ref.set(recorder.statuses, {});
      yield* TestClock.adjust("1 hour");
      yield* resuming;
      const early = yield* triggersOf(recorder);
      yield* TestClock.adjust("1 hour");
      yield* resuming;
      const late = yield* triggersOf(recorder);

      expect(outcome).toBe("held");
      expect(early).toStrictEqual([TRIGGER, SECOND_TRIGGER]);
      expect(late).toStrictEqual([TRIGGER, SECOND_TRIGGER, TRIGGER]);
    }),
  ));

test("起きた返事が無ければ、もう一方へ回す", ({ appStore }) =>
  timed(
    Effect.gen(function* passOn() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording();
      const resuming = resumeWake(env).pipe(Effect.provide(recorder.layer));
      yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      yield* TestClock.adjust("9 minutes");
      yield* resuming;
      const waiting = yield* triggersOf(recorder);
      yield* TestClock.adjust("1 minute");
      yield* resuming;
      const passed = yield* triggersOf(recorder);

      expect(waiting).toStrictEqual([TRIGGER]);
      expect(passed).toStrictEqual([TRIGGER, SECOND_TRIGGER]);
    }),
  ));

test("起きた返事があれば、ほかを起こさない", ({ appStore }) =>
  timed(
    Effect.gen(function* answer() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording();
      yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      const known = yield* answerRoutine(env, ACCOUNTS.first);
      const unknown = yield* answerRoutine(env, "nobody");
      yield* TestClock.adjust("1 hour");
      yield* resumeWake(env).pipe(Effect.provide(recorder.layer));
      const triggers = yield* triggersOf(recorder);

      expect([known, unknown]).toStrictEqual([true, false]);
      expect(triggers).toStrictEqual([TRIGGER]);
    }),
  ));

test("だれも返事をしないときは、6 回で止める", ({ appStore }) =>
  timed(
    Effect.gen(function* giveUp() {
      const { env } = appStore();
      yield* registerBoth(env);
      const recorder = yield* recording();
      yield* fireRoutine(env).pipe(Effect.provide(recorder.layer));
      yield* Effect.forEach(
        Arr.makeBy(ROUNDS, () => "10 minutes" as const),
        (wait) =>
          TestClock.adjust(wait).pipe(
            Effect.andThen(resumeWake(env).pipe(Effect.provide(recorder.layer))),
          ),
        { concurrency: 1 },
      );
      const triggers = yield* triggersOf(recorder);

      expect(triggers).toHaveLength(FIRES);
    }),
  ));

import {
  Array as Arr,
  Effect,
  Layer,
  Number as Num,
  Option,
  Predicate,
  Ref,
  String as Str,
  pipe,
} from "effect";
import type { Duration } from "effect";
import { Hex } from "effect/encoding";
import { HttpClient, HttpClientResponse } from "effect/http";
import type { HttpClientRequest } from "effect/http";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import type { AppStoreEnv } from "#/api/index.ts";
import type { Windows } from "#/measure-claude-usage/index.ts";

import { fireRoutine, recordUsage, resumeWake } from "./claude-routine.ts";
import type { Desk, FireOutcome } from "./claude-routine.ts";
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
const ROUNDS = 200;

/** @hime5 repositories.claude-routine.test.never */
const NEVER = 0;

/** @hime5 repositories.claude-routine.test.once */
const ONCE = 1;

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

/** @hime5 repositories.claude-routine.test.scene */
type Scene = Readonly<{
  fire: Effect.Effect<FireOutcome>;
  report: (account: string, windows: typeof Windows.Type) => Effect.Effect<boolean>;
  resumeAfter: (wait: Duration.Input) => Effect.Effect<readonly string[]>;
  triggers: Effect.Effect<readonly string[]>;
  requests: Effect.Effect<readonly Sent[]>;
  asked: Effect.Effect<number>;
  recover: Effect.Effect<void>;
}>;

const sceneOf = Effect.fn(function* sceneOf(
  env: AppStoreEnv,
  { statuses = {}, isUnread = true }: Readonly<{ statuses?: Statuses; isUnread?: boolean }> = {},
) {
  const recorder = yield* recording(statuses);
  const asked = yield* Ref.make(NEVER);
  const desk: Desk = {
    env,
    measure: Ref.update(asked, Num.increment),
    hasUnread: Effect.succeed(isUnread),
  };
  const sending = Effect.provide(recorder.layer);
  const triggers = triggersOf(recorder);
  return {
    fire: fireRoutine(desk).pipe(sending),
    report: (account, windows): Effect.Effect<boolean> =>
      recordUsage(desk, { account, windows }).pipe(sending),
    resumeAfter: (wait): Effect.Effect<readonly string[]> =>
      TestClock.adjust(wait).pipe(
        Effect.andThen(resumeWake(desk).pipe(sending)),
        Effect.andThen(triggers),
      ),
    triggers,
    requests: Ref.get(recorder.sent),
    asked: Ref.get(asked),
    recover: Ref.set(recorder.statuses, {}),
  } satisfies Scene;
});

/** @hime5 repositories.claude-routine.test.resets-at */
const RESETS_AT = 18_000_000;

/** @hime5 repositories.claude-routine.test.used */
const USED = { little: 0.1, much: 0.9, all: 1 } as const;

const windowsOf = (fiveHour: number, sevenDay: number): typeof Windows.Type => ({
  fiveHour: Option.some({ used: fiveHour, resetsAt: RESETS_AT }),
  sevenDay: Option.some({ used: sevenDay, resetsAt: RESETS_AT }),
});

/** @hime5 repositories.claude-routine.test.usage */
const USAGE = {
  roomy: windowsOf(USED.little, USED.little),
  busyWeek: windowsOf(USED.little, USED.much),
  full: windowsOf(USED.all, USED.much),
} as const;

const reportBoth = (
  { report }: Scene,
  first: typeof Windows.Type,
  second: typeof Windows.Type,
): Effect.Effect<boolean> =>
  report(ACCOUNTS.first, first).pipe(Effect.andThen(report(ACCOUNTS.second, second)));

const bothScene = Effect.fn(function* bothScene(
  env: AppStoreEnv,
  options: Parameters<typeof sceneOf>[1] = {},
) {
  yield* registerBoth(env);
  return yield* sceneOf(env, options);
});

/** @hime5 repositories.claude-routine.test.clock */
const clock = TestClock.layer();

const timed = <Value>(effect: Effect.Effect<Value>): Promise<Value> =>
  effect.pipe(Effect.provide(clock), Effect.runPromise);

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
      const scene = yield* sceneOf(env);
      const outcome = yield* scene.fire;
      const requests = yield* scene.requests;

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
      const scene = yield* sceneOf(env);
      const outcome = yield* scene.fire;
      const requests = yield* scene.requests;

      expect(outcome).toBe("missing");
      expect(requests).toStrictEqual([]);
    }),
  ));

test("受け口が 2 つあれば、残り容量を測ってから多いほうだけを起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* pickRoomier() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      const outcome = yield* scene.fire;
      const asked = yield* scene.asked;
      yield* scene.report(ACCOUNTS.first, USAGE.busyWeek);
      const waiting = yield* scene.triggers;
      yield* scene.report(ACCOUNTS.second, USAGE.roomy);
      const fired = yield* scene.triggers;

      expect({ outcome, asked, waiting, fired }).toStrictEqual({
        outcome: "held",
        asked: ONCE,
        waiting: [],
        fired: [SECOND_TRIGGER],
      });
    }),
  ));

test("測った直後の通知は、測り直さずに多いほうを起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* reuseReading() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* reportBoth(scene, USAGE.roomy, USAGE.busyWeek);
      const outcome = yield* scene.fire;
      const asked = yield* scene.asked;
      const fired = yield* scene.triggers;

      expect({ outcome, asked, fired }).toStrictEqual({
        outcome: "fired",
        asked: NEVER,
        fired: [TRIGGER],
      });
    }),
  ));

test("使い切ったアカウントは、枠が戻るまで起こさない", ({ appStore }) =>
  timed(
    Effect.gen(function* skipFull() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* reportBoth(scene, USAGE.full, USAGE.full);
      const outcome = yield* scene.fire;
      const early = yield* scene.resumeAfter("4 hours");
      yield* scene.resumeAfter("1 hour");
      const late = yield* scene.resumeAfter("5 minutes");

      expect({ outcome, early, late }).toStrictEqual({
        outcome: "held",
        early: [],
        late: [TRIGGER],
      });
    }),
  ));

test("残り容量が届かなければ、5 分待って分かっている範囲で起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* giveUpReading() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* scene.fire;
      yield* scene.report(ACCOUNTS.second, USAGE.busyWeek);
      const early = yield* scene.resumeAfter("4 minutes");
      const late = yield* scene.resumeAfter("1 minute");

      expect({ early, late }).toStrictEqual({ early: [], late: [SECOND_TRIGGER] });
    }),
  ));

test("2 つの残り容量が同時に届いても、起こすのは 1 つだけ", ({ appStore }) =>
  timed(
    Effect.gen(function* fireOnce() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* scene.fire;
      yield* Effect.forEach(
        [ACCOUNTS.first, ACCOUNTS.second],
        (account) => scene.report(account, USAGE.roomy),
        { concurrency: 2 },
      );
      const fired = yield* scene.triggers;

      expect(fired).toHaveLength(ONCE);
    }),
  ));

test("登録の無いアカウントの残り容量は受け取らない", ({ appStore }) =>
  timed(
    Effect.gen(function* rejectUnknown() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      const isKnown = yield* scene.report("nobody", USAGE.roomy);

      expect(isKnown).toBe(false);
    }),
  ));

test("起動を断られたアカウントは Retry-After まで休ませ、もう一方を起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* skipLimited() {
      const { env } = appStore();
      const scene = yield* bothScene(env, { statuses: { [TRIGGER]: LIMITED } });
      yield* reportBoth(scene, USAGE.roomy, USAGE.busyWeek);
      yield* scene.fire;
      yield* TestClock.adjust("1 hour");
      yield* scene.fire;
      const fired = yield* scene.triggers;

      expect(fired).toStrictEqual([TRIGGER, SECOND_TRIGGER, SECOND_TRIGGER]);
    }),
  ));

test("全部に断られたら預かり、休みが明けたら起こす", ({ appStore }) =>
  timed(
    Effect.gen(function* holdAndResume() {
      const { env } = appStore();
      const scene = yield* bothScene(env, {
        statuses: { [TRIGGER]: LIMITED, [SECOND_TRIGGER]: LIMITED },
      });
      yield* reportBoth(scene, USAGE.roomy, USAGE.roomy);
      const outcome = yield* scene.fire;
      yield* scene.recover;
      const early = yield* scene.resumeAfter("1 hour");
      yield* scene.resumeAfter("1 hour");
      const late = yield* scene.resumeAfter("5 minutes");

      expect({ outcome, early, late }).toStrictEqual({
        outcome: "held",
        early: [TRIGGER, SECOND_TRIGGER],
        late: [TRIGGER, SECOND_TRIGGER, TRIGGER],
      });
    }),
  ));

test("起こして 10 分たっても依頼が未読なら、もう一方へ回す", ({ appStore }) =>
  timed(
    Effect.gen(function* passOn() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* reportBoth(scene, USAGE.roomy, USAGE.busyWeek);
      yield* scene.fire;
      const waiting = yield* scene.resumeAfter("9 minutes");
      const passed = yield* scene.resumeAfter("1 minute");

      expect({ waiting, passed }).toStrictEqual({
        waiting: [TRIGGER],
        passed: [TRIGGER, SECOND_TRIGGER],
      });
    }),
  ));

test("依頼が読まれていれば、ほかを起こさない", ({ appStore }) =>
  timed(
    Effect.gen(function* alreadyRead() {
      const { env } = appStore();
      const scene = yield* bothScene(env, { isUnread: false });
      yield* reportBoth(scene, USAGE.roomy, USAGE.busyWeek);
      yield* scene.fire;
      yield* scene.resumeAfter("10 minutes");
      const fired = yield* scene.resumeAfter("1 hour");

      expect(fired).toStrictEqual([TRIGGER]);
    }),
  ));

test("だれも依頼を読まないときは、6 回で止める", ({ appStore }) =>
  timed(
    Effect.gen(function* giveUp() {
      const { env } = appStore();
      const scene = yield* bothScene(env);
      yield* scene.fire;
      yield* scene.resumeAfter("5 minutes").pipe(Effect.repeat({ times: ROUNDS }));
      const fired = yield* scene.triggers;

      expect(fired).toHaveLength(FIRES);
    }),
  ));

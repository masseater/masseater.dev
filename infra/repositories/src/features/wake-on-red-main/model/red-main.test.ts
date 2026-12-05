import type { ClaudeRequest } from "@masseater.dev/exposure-protocol/claude-requests";
import { Array as Arr, Duration, Effect, Option, Ref, String as Str, pipe } from "effect";
import { TestClock } from "effect/testing";
import { expect, test } from "vite-plus/test";

import type { Claims } from "#/entities/credential/index.ts";
import { appendLanded } from "#/entities/landed-pull/index.ts";
import type { QueuedEnv } from "#/shared/api/index.ts";
import { memoryStore } from "#/shared/lib/app-store.test.support.ts";

import { kindOf, wake } from "./red-main.ts";

const CLAIMS: typeof Claims.Type = {
  repository_owner: "masseater",
  repository_owner_id: "62135405",
  repository: "masseater/ecosystems",
  repository_id: "1473813525",
  event_name: "push",
  ref: "refs/heads/main",
  run_id: "11",
  run_attempt: "1",
  workflow_ref: "masseater/ecosystems/.github/workflows/verify.yml@refs/heads/main",
};

const DAILY_CLAIMS: typeof Claims.Type = {
  ...CLAIMS,
  event_name: "schedule",
  workflow_ref: "masseater/ecosystems/.github/workflows/daily.yml@refs/heads/main",
};

const VERIFY = Option.getOrThrow(kindOf(CLAIMS));
const DAILY = Option.getOrThrow(kindOf(DAILY_CLAIMS));

const TEN_MINUTES = Duration.fromInputUnsafe("10 minutes");
const AN_HOUR = Duration.fromInputUnsafe("1 hour");
const HALF_A_DAY = Duration.fromInputUnsafe("12 hours");
const ONCE = 1;
const TWICE = 2;

type Queue = Readonly<{ env: QueuedEnv; sent: Ref.Ref<readonly ClaudeRequest[]> }>;

const withQueue: Effect.Effect<Queue> = Effect.gen(function* withQueue() {
  const sent = yield* Ref.make<readonly ClaudeRequest[]>([]);
  const context = yield* Effect.context();
  const { env: store } = memoryStore();
  const send = (request: ClaudeRequest): Promise<void> =>
    sent.pipe(Ref.update(Arr.append(request)), Effect.runPromiseWith(context));
  return { env: { ...store, CLAUDE_REQUESTS: { send } }, sent };
});

const clock = TestClock.layer();

const run = <Value>(effect: Effect.Effect<Value>): Promise<Value> =>
  effect.pipe(Effect.provide(clock), Effect.runPromise);

test("main の verify の失敗を、実行の URL つきで一度だけ依頼に積む", () =>
  run(
    Effect.gen(function* firstFailure() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      const requests = yield* Ref.get(sent);
      const mentionsRun = pipe(
        requests,
        Arr.every(({ text }) =>
          Str.includes("https://github.com/masseater/ecosystems/actions/runs/11")(text),
        ),
      );
      const senders = pipe(
        requests,
        Arr.map(({ sender }) => sender),
      );

      expect(requests).toHaveLength(ONCE);
      expect(mentionsRun).toBe(true);
      expect(senders).toStrictEqual(["main-red"]);
    }),
  ));

test("30 分以内の続く失敗では、同じリポジトリの依頼を重ねない", () =>
  run(
    Effect.gen(function* quiet() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      yield* TestClock.adjust(TEN_MINUTES);
      const response = yield* wake({ env, claims: { ...CLAIMS, run_id: "12" }, kind: VERIFY });
      const answer: unknown = yield* Effect.promise(() => response.json());
      const requests = yield* Ref.get(sent);

      expect(answer).toStrictEqual({ woken: false });
      expect(requests).toHaveLength(ONCE);
    }),
  ));

test("1 時間たてば、続く失敗をもう一度積む", () =>
  run(
    Effect.gen(function* later() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      yield* TestClock.adjust(AN_HOUR);
      yield* wake({ env, claims: { ...CLAIMS, run_id: "12" }, kind: VERIFY });
      const requests = yield* Ref.get(sent);

      expect(requests).toHaveLength(TWICE);
    }),
  ));

test("verify と daily と publish 以外のワークフローは依頼に積まない", () => {
  const cache = {
    ...CLAIMS,
    workflow_ref: "masseater/ecosystems/.github/workflows/cache.yml@refs/heads/main",
  };

  expect(Option.isNone(kindOf(cache))).toBe(true);
});

const PUBLISH_CLAIMS: typeof Claims.Type = {
  ...CLAIMS,
  event_name: "workflow_dispatch",
  workflow_ref: "masseater/ecosystems/.github/workflows/publish.yml@refs/heads/main",
};

test("publish の失敗は publish の依頼として積み、verify の依頼とは別に数える", () =>
  run(
    Effect.gen(function* publishFailure() {
      const { env, sent } = yield* withQueue;
      const publish = Option.getOrThrow(kindOf(PUBLISH_CLAIMS));
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      yield* wake({ env, claims: PUBLISH_CLAIMS, kind: publish });
      const requests = yield* Ref.get(sent);
      const senders = pipe(
        requests,
        Arr.map(({ sender }) => sender),
      );
      const mentionsPublish = pipe(
        requests,
        Arr.some(
          ({ sender, text }) =>
            sender === "publish-red" && Str.includes("publish が失敗した")(text),
        ),
      );

      expect(senders).toStrictEqual(["main-red", "publish-red"]);
      expect(mentionsPublish).toBe(true);
    }),
  ));

test("daily の失敗は daily の依頼として、実行の URL つきで積む", () =>
  run(
    Effect.gen(function* dailyFailure() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: DAILY_CLAIMS, kind: DAILY });
      const requests = yield* Ref.get(sent);
      const senders = pipe(
        requests,
        Arr.map(({ sender }) => sender),
      );
      const mentions = (part: string): boolean =>
        pipe(
          requests,
          Arr.every(({ text }) => Str.includes(part)(text)),
        );

      expect(senders).toStrictEqual(["daily-red"]);
      expect(mentions("daily が失敗した")).toBe(true);
      expect(mentions("https://github.com/masseater/ecosystems/actions/runs/11")).toBe(true);
    }),
  ));

const woken = (response: Response): Effect.Effect<unknown> => Effect.promise(() => response.json());

test("daily の依頼は 12 時間は重ねず、たてばもう一度積む", () =>
  run(
    Effect.gen(function* dailyQuiet() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: DAILY_CLAIMS, kind: DAILY });
      yield* TestClock.adjust(AN_HOUR);
      const again = yield* wake({ env, claims: { ...DAILY_CLAIMS, run_id: "12" }, kind: DAILY });
      yield* TestClock.adjust(HALF_A_DAY);
      yield* wake({ env, claims: { ...DAILY_CLAIMS, run_id: "13" }, kind: DAILY });
      const answer = yield* woken(again);
      const requests = yield* Ref.get(sent);

      expect(answer).toStrictEqual({ woken: false });
      expect(requests).toHaveLength(TWICE);
    }),
  ));

test("verify の依頼の直後でも、daily の依頼は積む", () =>
  run(
    Effect.gen(function* separate() {
      const { env, sent } = yield* withQueue;
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      yield* wake({ env, claims: DAILY_CLAIMS, kind: DAILY });
      const requests = yield* Ref.get(sent);

      expect(requests).toHaveLength(TWICE);
    }),
  ));

test("verify の失敗の依頼には、直前にキューが入れた PR の一覧を添える", () =>
  run(
    Effect.gen(function* withLanded() {
      const { env, sent } = yield* withQueue;
      yield* appendLanded({
        env,
        repositoryId: CLAIMS.repository_id,
        landed: [
          { number: 7, title: "first change", sha: "aaa", at: 1 },
          { number: 8, title: "second change", sha: "bbb", at: 2 },
        ],
      });
      yield* wake({ env, claims: CLAIMS, kind: VERIFY });
      const requests = yield* Ref.get(sent);
      const mentions = (part: string): boolean =>
        pipe(
          requests,
          Arr.every(({ text }) => Str.includes(part)(text)),
        );

      expect(mentions("#7 first change (aaa)")).toBe(true);
      expect(mentions("#8 second change (bbb)")).toBe(true);
    }),
  ));

import {
  DateTime,
  Duration,
  Effect,
  Option,
  MutableRef,
  Record as Rec,
  Predicate,
  Schema,
} from "effect";
import { constVoid } from "effect/Function";
import { expect, test } from "vite-plus/test";

import { STARTUP, PLAYER_IMAGE } from "#/config/index.ts";
import { Outcomes } from "#/outcome/index.ts";

import { alarmed } from "./perform.ts";
import type { AudioBucket } from "./perform.ts";
import { arm, lastRun } from "./player-state.ts";
import type { PlayerStorage } from "./player-state.ts";
import type { PlayerContainer } from "./run-player.ts";

/** @hime5 three-twelve.alarm.test.outcomes */
const OUTCOMES = [{ status: "empty", guildId: "1", guildName: "作業鯖" }] as const;

/** @hime5 three-twelve.alarm.test.audio */
const audio: AudioBucket = { get: () => Promise.resolve({ body: new ReadableStream() }) };

const audioRejecting = (reason: string): AudioBucket => ({
  get: () => Promise.reject(new Error(reason)),
});

/** @hime5 three-twelve.alarm.test.scene */
type Scene = Readonly<{
  stage: Readonly<{ storage: PlayerStorage; container: PlayerContainer }>;
  plays: () => number;
}>;

/** @hime5 three-twelve.alarm.test.no-plays */
const NO_PLAYS = 0;

const storageWith = (
  entries: Readonly<Record<string, unknown>>,
): Readonly<{ storage: PlayerStorage; alarmAt: () => Option.Option<number> }> => {
  const stored = new Map(Rec.toEntries(entries));
  const alarm = MutableRef.make(Option.none<number>());
  return {
    storage: {
      get: (key) => Promise.resolve(stored.get(key)),
      put: (key, value): Promise<void> => {
        stored.set(key, value);
        return Promise.resolve();
      },
      setAlarm: (scheduledTime): Promise<void> => {
        MutableRef.set(alarm, Option.some(scheduledTime));
        return Promise.resolve();
      },
    },
    alarmAt: () => MutableRef.get(alarm),
  };
};

type PlayerProcess = Awaited<ReturnType<PlayerContainer["exec"]>>;

const encodeOutcomes = Schema.encodeEffect(Schema.fromJsonString(Outcomes));

/** @hime5 three-twelve.alarm.test.pid */
const PID = 1;

/** @hime5 three-twelve.alarm.test.exit-ok */
const EXIT_OK = 0;

/** @hime5 three-twelve.alarm.test.encoder */
const encoder = new TextEncoder();

const exited = (stdout: string): PlayerProcess => ({
  stdin: Option.getOrNull(Option.none<WritableStream>()),
  stdout: Option.getOrNull(Option.none<ReadableStream>()),
  stderr: Option.getOrNull(Option.none<ReadableStream>()),
  pid: PID,
  isPty: false,
  exitCode: Promise.resolve(EXIT_OK),
  output: () =>
    Promise.resolve({
      stdout: encoder.encode(stdout).buffer,
      stderr: encoder.encode("").buffer,
      exitCode: EXIT_OK,
    }),
  kill: constVoid,
  resize: constVoid,
});

const sceneAt = (startAt: number): Scene => {
  const plays = MutableRef.make(NO_PLAYS);
  const running = MutableRef.make(false);
  const { storage } = storageWith({ token: "bot-token", startAt });
  return {
    stage: {
      storage,
      container: {
        get running(): boolean {
          return MutableRef.get(running);
        },
        images: { [PLAYER_IMAGE]: "player:test" },
        start: (): void => {
          MutableRef.set(running, true);
        },
        destroy: (): Promise<void> => {
          MutableRef.set(running, false);
          return Promise.resolve();
        },
        exec: (_command, options): Promise<PlayerProcess> => {
          if (Predicate.isNotUndefined(options)) {
            MutableRef.increment(plays);
          }
          return Effect.runPromise(encodeOutcomes(OUTCOMES).pipe(Effect.map(exited)));
        },
      },
    },
    plays: () => MutableRef.get(plays),
  };
};

const sceneWithBrokenContainer = (startAt: number): Scene => {
  const scene = sceneAt(startAt);
  return {
    stage: {
      storage: scene.stage.storage,
      container: {
        ...scene.stage.container,
        get running(): boolean {
          throw new Error("the container is gone");
        },
      },
    },
    plays: scene.plays,
  };
};

/** @hime5 three-twelve.alarm.test.seen */
type Seen = Readonly<{ plays: number; lastRun: unknown }>;

/** @hime5 three-twelve.alarm.test.not-yet */
const NOT_YET = Number.MAX_SAFE_INTEGER;

/** @hime5 three-twelve.alarm.test.long-ago */
const LONG_AGO = 1;

/** @hime5 three-twelve.alarm.test.once */
const ONCE = 1;

/** @hime5 three-twelve.alarm.test.twice */
const TWICE = 2;

/** @hime5 three-twelve.alarm.test.never */
const NEVER = 0;

/** @hime5 three-twelve.alarm.test.margin */
const MARGIN = { minutes: 1 } as const;

const ring = (scene: Scene, bucket: AudioBucket, times: number): Promise<Seen> =>
  Effect.runPromise(
    Effect.gen(function* alarms() {
      yield* Effect.repeat(alarmed(scene.stage, bucket), { times: times - ONCE });
      const last = yield* lastRun(scene.stage.storage);
      return { plays: scene.plays(), lastRun: Option.getOrUndefined(last) };
    }),
  );

const armedLead = (): Promise<number> =>
  Effect.runPromise(
    Effect.gen(function* armInAnHour() {
      const { storage, alarmAt } = storageWith({});
      const now = yield* DateTime.now;
      const startAt = now.pipe(DateTime.add({ hours: 1 }), DateTime.toEpochMillis);
      yield* arm(storage, startAt);
      const wakeAt = yield* Effect.fromOption(alarmAt());
      return startAt - wakeAt;
    }),
  );

test("流す時刻より前に起動できたら done を残す", () =>
  expect(ring(sceneAt(NOT_YET), audio, ONCE)).resolves.toMatchObject({
    plays: ONCE,
    lastRun: { status: "done", outcomes: OUTCOMES },
  }));

test("同じ startAt の alarm がやり直されても、プレイヤーは一度しか動かさない", () =>
  expect(ring(sceneAt(NOT_YET), audio, TWICE)).resolves.toMatchObject({
    plays: ONCE,
    lastRun: { status: "failed", reason: "alarm retried after an interrupted run" },
  }));

test("音源の取得が拒否されても alarm は投げず、failed を残す", () =>
  expect(ring(sceneAt(NOT_YET), audioRejecting("r2 is down"), ONCE)).resolves.toMatchObject({
    plays: NEVER,
    lastRun: { status: "failed", reason: "Error: r2 is down" },
  }));

test("想定していない例外でも alarm は投げず、failed を残す", () =>
  expect(ring(sceneWithBrokenContainer(NOT_YET), audio, ONCE)).resolves.toMatchObject({
    plays: NEVER,
    lastRun: { status: "failed", reason: "Error: the container is gone" },
  }));

test("コンテナの起動が流す時刻を過ぎたら、遅れを late として残す", () =>
  expect(ring(sceneAt(LONG_AGO), audio, ONCE)).resolves.toMatchObject({
    plays: ONCE,
    lastRun: { status: "late", outcomes: OUTCOMES },
  }));

test("起動の猶予を使い切っても、流す時刻まで余裕が残る", () => {
  const budget = Duration.times(Duration.fromInputUnsafe(STARTUP.spacing), STARTUP.probes);
  const required = Duration.sum(budget, Duration.fromInputUnsafe(MARGIN));
  return expect(armedLead()).resolves.toBeGreaterThanOrEqual(Duration.toMillis(required));
});

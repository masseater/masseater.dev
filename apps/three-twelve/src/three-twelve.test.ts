import { Effect, MutableRef, Array as Arr } from "effect";
import { beforeEach, expect, test } from "vite-plus/test";

import { BASE_PATH } from "#/config/index.ts";

import { Stage, respond } from "./routes.ts";
import type { PlayerRpc, AudioStore, Limiter } from "./routes.ts";

/** @hime5 three-twelve.three-twelve.test.known-token */
const KNOWN_TOKEN = "known.bot-token";

/** @hime5 three-twelve.three-twelve.test.flooded */
const flooded = MutableRef.make(false);

const flood = (): void => {
  MutableRef.set(flooded, true);
};

/** @hime5 three-twelve.three-twelve.test.limited */
const limited = MutableRef.make<readonly string[]>([]);

const limitedKeys = (): readonly string[] => MutableRef.get(limited);

/** @hime5 three-twelve.three-twelve.test.calls */
const calls = MutableRef.make<readonly string[]>([]);

const recordedCalls = (): readonly string[] => MutableRef.get(calls);

const resetCalls = (): void => {
  MutableRef.set(calls, []);
  MutableRef.set(flooded, false);
  MutableRef.set(limited, []);
};

const record = (call: string): void => {
  MutableRef.update(calls, Arr.append(call));
};

/** @hime5 three-twelve.three-twelve.test.player */
const player: PlayerRpc = {
  setToken: () =>
    Effect.sync(() => {
      record("setToken");
    }),
  isToken: (token) =>
    Effect.sync(() => {
      record("isToken");
    }).pipe(Effect.as(token === KNOWN_TOKEN)),
  lastRun: () =>
    Effect.sync(() => {
      record("lastRun");
    }).pipe(Effect.as({ status: "played" })),
  arm: () =>
    Effect.sync(() => {
      record("arm");
    }),
};

/** @hime5 three-twelve.three-twelve.test.audio */
const audio: AudioStore = {
  put: () => {
    record("audio.put");
    return Promise.resolve();
  },
};

/** @hime5 three-twelve.three-twelve.test.limiter */
const limiter: Limiter = {
  limit: ({ key }) => {
    MutableRef.update(limited, Arr.append(key));
    return Promise.resolve({ success: !MutableRef.get(flooded) });
  },
};

/** @hime5 three-twelve.three-twelve.test.stage */
const stage = { player, audio, limiter };

beforeEach(resetCalls);

/** @hime5 three-twelve.three-twelve.test.origin */
const ORIGIN = "https://masseater.dev";

/** @hime5 three-twelve.three-twelve.test.ok */
const OK = 200;

/** @hime5 three-twelve.three-twelve.test.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 three-twelve.three-twelve.test.not-found */
const NOT_FOUND = 404;

/** @hime5 three-twelve.three-twelve.test.too-many */
const TOO_MANY = 429;

/** @hime5 three-twelve.three-twelve.test.ip */
const IP = "192.0.2.1";

const call = (
  method: string,
  path: string,
  headers: Readonly<Record<string, string>>,
): Effect.Effect<Response> =>
  respond(new Request(`${ORIGIN}${BASE_PATH}${path}`, { method, headers })).pipe(
    Effect.provideService(Stage, stage),
  );

const jsonOf = (response: Response): Effect.Effect<unknown> =>
  Effect.promise(() => response.json());

test("知らない bot のトークンは 401 で断り、状態を読まない", () =>
  Effect.runPromise(
    Effect.gen(function* unknownToken() {
      const response = yield* call("GET", "/status", { authorization: "Bot unknown.token" });
      const body = yield* jsonOf(response);

      expect(response.status).toBe(UNAUTHORIZED);
      expect(body).toStrictEqual({ error: "unknown bot token" });
      expect(recordedCalls()).toStrictEqual(["isToken"]);
    }),
  ));

test("トークンの無いリクエストは 401 で断り、曲を置かない", () =>
  Effect.runPromise(
    Effect.gen(function* withoutToken() {
      const response = yield* call("PUT", "/audio", {});

      expect(response.status).toBe(UNAUTHORIZED);
      expect(recordedCalls()).toStrictEqual(["isToken"]);
    }),
  ));

test("登録した bot のトークンなら状態を返す", () =>
  Effect.runPromise(
    Effect.gen(function* knownToken() {
      const response = yield* call("GET", "/status", { authorization: `Bot ${KNOWN_TOKEN}` });
      const body = yield* jsonOf(response);

      expect(response.status).toBe(OK);
      expect(body).toStrictEqual({ lastRun: { status: "played" } });
      expect(recordedCalls()).toStrictEqual(["isToken", "lastRun"]);
    }),
  ));

test("無い経路はトークンを確かめる前に 404 で断る", () =>
  Effect.runPromise(
    Effect.gen(function* unknownRoute() {
      const response = yield* call("DELETE", "/audio", { authorization: `Bot ${KNOWN_TOKEN}` });

      expect(response.status).toBe(NOT_FOUND);
      expect(recordedCalls()).toStrictEqual([]);
    }),
  ));

test("上限を超えた送信元は、トークンを確かめる前に 429 で断る", () =>
  Effect.runPromise(
    Effect.gen(function* refusesFlood() {
      flood();
      const status = yield* call("GET", "/status", { authorization: `Bot ${KNOWN_TOKEN}` });
      const token = yield* call("PUT", "/token", { authorization: "Bot unknown.token" });

      expect(status.status).toBe(TOO_MANY);
      expect(token.status).toBe(TOO_MANY);
      expect(recordedCalls()).toStrictEqual([]);
    }),
  ));

test("上限は送信元の IP ごとに数える", () =>
  Effect.runPromise(
    Effect.gen(function* countsByIp() {
      yield* call("GET", "/status", { "cf-connecting-ip": IP });

      expect(limitedKeys()).toStrictEqual([IP]);
    }),
  ));

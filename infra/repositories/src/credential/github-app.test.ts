import { Effect, Option, Schema, String as Str } from "effect";
import { Hex } from "effect/encoding";
import { expect, test } from "vite-plus/test";

import { writeSealed } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

import { readApp } from "./github-app.ts";

/** @hime5 repositories.github-app.test.memory-store */
type MemoryStore = Readonly<{
  env: AppStoreEnv;
  rows: Readonly<{
    get: (name: string) => Option.Option<string>;
    set: (name: string, value: string) => void;
    remove: (name: string) => void;
    names: () => readonly string[];
  }>;
}>;

/** @hime5 repositories.github-app.test.key-bytes */
const KEY_BYTES = 32;

const randomKey = (): string => Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

/** @hime5 repositories.github-app.test.app-row */
const APP_ROW = "app";

/** @hime5 repositories.github-app.test.sealed-prefix */
const SEALED_PREFIX = "v1.";

/** @hime5 repositories.github-app.test.fake-pem */
const FAKE_PEM = "obviously-fake-pem";

/** @hime5 repositories.github-app.test.app */
const APP = { id: 1, slug: "masseater-manager", pem: FAKE_PEM };

type Env = MemoryStore["env"];

const encodeJson = Schema.encodeOption(Schema.fromJsonString(Schema.Unknown));

/** @hime5 repositories.github-app.test.app-json */
const APP_JSON = Option.getOrElse(encodeJson(APP), () => "");

const isSealed = (stored: Option.Option<string>): boolean =>
  Option.exists(
    stored,
    (value) => Str.startsWith(SEALED_PREFIX)(value) && !Str.includes(FAKE_PEM)(value),
  );

const failureOf = (env: Env): Effect.Effect<string> =>
  readApp(env).pipe(
    Effect.match({ onFailure: ({ message }) => message, onSuccess: () => "read without failing" }),
  );

test("App がまだ無ければ何も返さない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* absent() {
      const { env } = appStore();
      const app = yield* readApp(env);

      expect(app).toStrictEqual(Option.none());
    }),
  ));

test("変更前に平文で置かれた App はそのまま読め、読んだときに封筒へ書き換わる", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* legacy() {
      const { env, rows } = appStore({ [APP_ROW]: APP_JSON });
      const first = yield* readApp(env);
      const migrated = rows.get(APP_ROW);
      const second = yield* readApp(env);

      expect(first).toStrictEqual(Option.some(APP));
      expect(isSealed(migrated)).toBe(true);
      expect(second).toStrictEqual(Option.some(APP));
    }),
  ));

test("封筒で置かれた App は復号して読める", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* sealed() {
      const { env } = appStore();
      yield* writeSealed({ env, name: APP_ROW, plaintext: APP_JSON });
      const app = yield* readApp(env);

      expect(app).toStrictEqual(Option.some(APP));
    }),
  ));

test("復号できない封筒は GitHubAppFailed になり、暗号文を App として扱わない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* undecryptable() {
      const { env } = appStore();
      yield* writeSealed({ env, name: APP_ROW, plaintext: APP_JSON });
      const failure = yield* failureOf({ ...env, SEAL_KEY: randomKey() });

      expect(failure).toContain("could not be opened");
    }),
  ));

test("中身が App の形でないときの失敗は、保管していた値を含まない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* malformed() {
      const { env } = appStore({ [APP_ROW]: `${FAKE_PEM}-that-is-not-json` });
      const failure = yield* failureOf(env);

      expect(failure).toBe("the stored GitHub App is malformed");
    }),
  ));

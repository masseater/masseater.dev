import { Effect, Option, String as Str } from "effect";
import { Hex } from "effect/encoding";
import { expect, test } from "vite-plus/test";

import { forgetUsageToken, readUsageToken, registerUsageToken } from "./usage-token-store.ts";

/** @hime5 repositories.usage-token-store.test.key-bytes */
const KEY_BYTES = 32;

const randomToken = (): string =>
  `sk-ant-oat01-${Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)))}`;

test("長期トークンを封をして置き、アカウントの名前で読む", ({ appStore }) =>
  Effect.gen(function* storeToken() {
    const { env, rows } = appStore();
    const token = randomToken();
    const registered = yield* registerUsageToken({
      env,
      registration: { account: "first", token },
    });
    const first = yield* readUsageToken(env, "first");
    const second = yield* readUsageToken(env, "second");
    const stored = rows.get("claude_usage_token:first");

    expect(registered).toBe(true);
    expect(Option.exists(stored, (sealed) => !Str.includes(token)(sealed))).toBe(true);
    expect({ first, second }).toStrictEqual({
      first: Option.some(token),
      second: Option.none(),
    });
  }).pipe(Effect.runPromise));

test("形の違う長期トークンは登録しない", ({ appStore }) =>
  Effect.gen(function* rejectMalformed() {
    const { env, rows } = appStore();
    const registered = yield* registerUsageToken({
      env,
      registration: { account: "first", token: "not-a-token" },
    });

    expect(registered).toBe(false);
    expect(rows.names()).toStrictEqual([]);
  }).pipe(Effect.runPromise));

test("断られた長期トークンを消すと、もう読めない", ({ appStore }) =>
  Effect.gen(function* forgetRefused() {
    const { env } = appStore();
    yield* registerUsageToken({ env, registration: { account: "first", token: randomToken() } });
    yield* forgetUsageToken(env, "first");
    const first = yield* readUsageToken(env, "first");

    expect(first).toStrictEqual(Option.none());
  }).pipe(Effect.runPromise));

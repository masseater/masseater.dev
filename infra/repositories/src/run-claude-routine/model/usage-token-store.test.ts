import { Effect, Option, String as Str } from "effect";
import { Hex } from "effect/encoding";
import { expect, test } from "vite-plus/test";

import { registerRoutine } from "./routine-store.ts";
import { readUsageTokens, registerUsageToken } from "./usage-token-store.ts";

/** @hime5 repositories.usage-token-store.test.key-bytes */
const KEY_BYTES = 32;

const randomToken = (): string =>
  `sk-ant-oat01-${Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)))}`;

/** @hime5 repositories.usage-token-store.test.trigger */
const TRIGGER = "trig_01TestRoutine";

test("長期トークンを封をして置き、受け口のあるアカウントの分だけを渡す", ({ appStore }) =>
  Effect.gen(function* handTokens() {
    const { env, rows } = appStore();
    const token = randomToken();
    yield* registerRoutine({
      env,
      routine: { account: "first", triggerId: TRIGGER, token: randomToken() },
    });
    const registered = yield* registerUsageToken({
      env,
      registration: { account: "first", token },
    });
    yield* registerUsageToken({ env, registration: { account: "second", token: randomToken() } });
    const tokens = yield* readUsageTokens(env);
    const stored = rows.get("claude_usage_token:first");

    expect(registered).toBe(true);
    expect(Option.exists(stored, (sealed) => !Str.includes(token)(sealed))).toBe(true);
    expect(tokens).toStrictEqual([{ account: "first", token }]);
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

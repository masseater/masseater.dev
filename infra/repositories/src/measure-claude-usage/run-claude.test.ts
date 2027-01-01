import { Array as Arr, Effect, Exit, Ref } from "effect";
import { expect, test, vi } from "vite-plus/test";

import { runClaude } from "./run-claude.ts";
import type { Machine } from "./run-claude.ts";

/** @hime5 repositories.run-claude.test.token */
const TOKEN = "test-token";

/** @hime5 repositories.run-claude.test.answer */
const ANSWER = '{"type":"result"}';

/** @hime5 repositories.run-claude.test.ok */
const OK = 0;

/** @hime5 repositories.run-claude.test.once */
const ONCE = 1;

const encoded = (text: string): ArrayBuffer => {
  const bytes = new TextEncoder().encode(text);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
};

/** @hime5 repositories.run-claude.test.scene */
type Scene = Readonly<{
  calls: Ref.Ref<readonly string[]>;
  answer: Effect.Effect<string>;
  start: Machine["start"];
}>;

const fakeMachine = ({ calls, answer, start }: Scene): Machine => {
  const note = (call: string): Effect.Effect<void> => Ref.update(calls, Arr.append(call));
  return {
    running: false,
    start,
    exec: (command, { env = {} }) =>
      note(`exec ${env["CLAUDE_CODE_OAUTH_TOKEN"] ?? ""} ${String(command.includes(TOKEN))}`).pipe(
        Effect.as({
          output: () =>
            answer.pipe(
              Effect.map((text) => ({ exitCode: OK, stdout: encoded(text) })),
              Effect.runPromise,
            ),
        }),
        Effect.runPromise,
      ),
    destroy: () => Effect.runPromise(note("destroy")),
  };
};

const ran = Effect.fn(function* ran(answer: Effect.Effect<string>) {
  const calls = yield* Ref.make<readonly string[]>([]);
  const start = vi.fn<Machine["start"]>();
  const exit = yield* Effect.exit(runClaude(fakeMachine({ calls, answer, start }), TOKEN));
  return { exit, starts: start.mock.calls.length, calls: yield* Ref.get(calls) };
});

test("コンテナで Claude Code を動かし、トークンは環境変数だけで渡して片付ける", () =>
  Effect.gen(function* runOnce() {
    const { exit, starts, calls } = yield* ran(Effect.succeed(ANSWER));

    expect(exit).toStrictEqual(Exit.succeed(ANSWER));
    expect(starts).toBe(ONCE);
    expect(calls).toStrictEqual([`exec ${TOKEN} false`, "destroy"]);
  }).pipe(Effect.runPromise));

test("途中で失敗してもコンテナを残さない", () =>
  Effect.gen(function* failOnce() {
    const { exit, starts, calls } = yield* ran(Effect.die("crashed"));

    expect(Exit.isFailure(exit)).toBe(true);
    expect(starts).toBe(ONCE);
    expect(calls).toStrictEqual([`exec ${TOKEN} false`, "destroy"]);
  }).pipe(Effect.runPromise));

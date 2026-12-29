import { defineHook, handleHook } from "@r_masseater/agent-effect-plugins";
import { once } from "@r_masseater/node-repo/local-state";
import { DateTime, Effect, FileSystem, Option, Path, String as Str } from "effect";
import { Command } from "effect/cli";

import { asWatashi } from "#/api/index.ts";
import { credential } from "#/authenticate-user/index.ts";
import { settings } from "#/config/index.ts";
import type { Settings } from "#/config/index.ts";
import type { PushError } from "#/push-session/index.ts";
import { pushSession } from "#/push-session/index.ts";
import type { Services } from "#/services.ts";

/** @hime5 watashi.hook-command.stop */
type Stop = Readonly<{ session_id: string; transcript_path: string; cwd: string }>;

const logHookError = (
  failure: Readonly<{ home: string; message: string }>,
): Effect.Effect<void, never, FileSystem.FileSystem | Path.Path> =>
  Effect.gen(function* log() {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const now = yield* DateTime.now;
    yield* fs.makeDirectory(failure.home, { recursive: true });
    const line = `${DateTime.formatIso(now)} ${failure.message}\n`;
    yield* fs.writeFileString(path.join(failure.home, "hook.log"), line, { flag: "a" });
  }).pipe(Effect.ignore);

const send = (current: Settings, input: Stop): Effect.Effect<void, PushError, Services> =>
  Effect.gen(function* sendSession() {
    const found = yield* credential(current);
    if (Option.isNone(found)) {
      return;
    }
    const path = yield* Path.Path;
    const request = {
      kind: "claude-code" as const,
      session: input.session_id,
      transcript: input.transcript_path,
      cwd: input.cwd,
    };
    yield* once(
      { in: path.join(current.home, "locks"), name: `claude-code-${input.session_id}` },
      asWatashi({ url: current.url, credential: found.value })(pushSession(current)(request)),
    );
  });

/**
 * @hime5 watashi.hook-command.stop-hook
 * @internal
 */
export const stopHook = defineHook({
  entry: import.meta.url,
  on: { Stop: {} },
  command: ["dist/main.mjs", "hook", "stop"],
  node: ["--use-env-proxy"],
  async: true,
  run: (input) =>
    Effect.gen(function* sendOnStop() {
      const current = yield* settings;
      if (current.send && Str.isNonEmpty(input.transcript_path)) {
        yield* send(current, input);
      }
      return {};
    }),
});

/** @hime5 watashi.hook-command.stop-command */
const stopCommand = Command.make("stop", {}, () =>
  Effect.gen(function* runStop() {
    const current = yield* settings;
    yield* handleHook(stopHook).pipe(
      Effect.catchCause((cause) => logHookError({ home: current.home, message: String(cause) })),
    );
  }),
).pipe(
  Command.withDescription(
    "Claude Code の Stop フックとして動く（WATASHI_SEND_CONVERSATIONS=1 の環境だけ送る）",
  ),
);

/**
 * @hime5 watashi.hook-command.hook-command
 * @internal
 */
export const hookCommand = Command.make("hook").pipe(
  Command.withDescription("Claude Code のフックとして動く"),
  Command.withSubcommands([stopCommand]),
);

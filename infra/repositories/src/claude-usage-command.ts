import { mask } from "@r_masseater/node-repo/actions";
import { run } from "@r_masseater/node-repo/process";
import { Config, Console, Effect, Option, Redacted, Schema } from "effect";
import { Command } from "effect/cli";

import { brokerIdToken, sendToBroker } from "#/credential/index.ts";
import { ReadingJson, readWindows } from "#/measure-claude-usage/index.ts";

/** @hime5 repositories.claude-usage-command.path */
const PATH = "claude/usage";

/** @hime5 repositories.claude-usage-command.claude */
const CLAUDE = [
  "dlx",
  "@anthropic-ai/claude-code@stable",
  "--print",
  "Reply OK",
  "--model",
  "haiku",
  "--safe-mode",
  "--tools",
  "",
  "--system-prompt",
  "Reply OK",
  "--no-session-persistence",
  "--output-format",
  "stream-json",
  "--verbose",
] as const;

const answered = Effect.fn(function* answered(token: Redacted.Redacted) {
  return yield* run("vp", CLAUDE, {
    env: { CLAUDE_CODE_OAUTH_TOKEN: Redacted.value(token) },
  }).pipe(
    Effect.catchTag("CommandFailed", ({ code, output }) =>
      Console.log(`Claude Code exited with ${code}`).pipe(Effect.as(output)),
    ),
  );
});

/** @hime5 repositories.claude-usage-command.measure */
const measure = Effect.gen(function* measure() {
  const account = yield* Config.String("ACCOUNT");
  const token = yield* Config.Redacted("CLAUDE_USAGE_TOKEN");
  const output = yield* answered(token);
  const windows = readWindows(output);
  yield* Console.log(
    `five_hour: ${Option.isSome(windows.fiveHour)}, seven_day: ${Option.isSome(windows.sevenDay)}`,
  );
  const body = yield* Schema.encodeEffect(ReadingJson)({ account, windows });
  const oidc = yield* brokerIdToken;
  yield* mask(oidc);
  yield* sendToBroker({ path: PATH, oidc, body });
});

/**
 * @hime5 repositories.claude-usage-command.command
 * @internal
 */
export const command = Command.make("claude-usage", {}, () => measure);

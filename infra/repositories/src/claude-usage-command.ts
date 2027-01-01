import { mask } from "@r_masseater/node-repo/actions";
import { run } from "@r_masseater/node-repo/process";
import { Console, Effect, Option, Schema } from "effect";
import { Command } from "effect/cli";

import { brokerIdToken, sendToBroker } from "#/credential/index.ts";
import { ReadingJson, UsageTokensJson, readWindows } from "#/measure-claude-usage/index.ts";

/** @hime5 repositories.claude-usage-command.paths */
const PATHS = { usage: "claude/usage", tokens: "claude/usage-tokens" } as const;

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

type UsageToken = (typeof UsageTokensJson.Type)[number];

const post = Effect.fn(function* post(path: string, body: string) {
  const oidc = yield* brokerIdToken;
  yield* mask(oidc);
  return yield* sendToBroker({ path, oidc, body });
});

const answered = Effect.fn(function* answered(token: string) {
  return yield* run("vp", CLAUDE, {
    env: { CLAUDE_CODE_OAUTH_TOKEN: token },
  }).pipe(
    Effect.catchTag("CommandFailed", ({ code, output }) =>
      Console.log(`Claude Code exited with ${code}`).pipe(Effect.as(output)),
    ),
  );
});

const measure = Effect.fn(function* measure({ account, token }: UsageToken) {
  yield* mask(token);
  const output = yield* answered(token);
  const windows = readWindows(output);
  yield* Console.log(
    `${account}: five_hour ${Option.isSome(windows.fiveHour)}, seven_day ${Option.isSome(windows.sevenDay)}`,
  );
  const body = yield* Schema.encodeEffect(ReadingJson)({ account, windows });
  yield* post(PATHS.usage, body);
});

/** @hime5 repositories.claude-usage-command.measure-all */
const measureAll = Effect.gen(function* measureAll() {
  const body = yield* post(PATHS.tokens, "");
  const tokens = yield* Schema.decodeEffect(UsageTokensJson)(body);
  yield* Effect.forEach(tokens, measure, { concurrency: "unbounded", discard: true });
});

/**
 * @hime5 repositories.claude-usage-command.command
 * @internal
 */
export const command = Command.make("claude-usage", {}, () => measureAll);

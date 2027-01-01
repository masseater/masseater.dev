import { Effect, Schema } from "effect";
import { Command } from "effect/cli";

import { writeReport } from "#/output.ts";
import { sessionWork, workSummary } from "#/sum-claude-work/index.ts";

import { dirFlag, outFlag } from "./flags.ts";

/** @hime5 work-metrics.claude-command.tool-row */
const ToolRow = Schema.Struct({
  tool: Schema.String,
  calls: Schema.Finite,
  failures: Schema.Finite,
  seconds: Schema.Finite,
});

/** @hime5 work-metrics.claude-command.work-row */
const WorkRow = Schema.Struct({
  session: Schema.String,
  requests: Schema.Finite,
  apiErrors: Schema.Finite,
  inputTokens: Schema.Finite,
  outputTokens: Schema.Finite,
  cacheReadTokens: Schema.Finite,
  cacheCreationTokens: Schema.Finite,
  costUsd: Schema.Finite,
  apiSeconds: Schema.Finite,
  tools: Schema.Array(ToolRow),
});

const runClaude = Effect.fn(function* runClaude(input: Readonly<{ dir: string; out: string }>) {
  const works = yield* sessionWork(input.dir);
  yield* writeReport({
    out: input.out,
    name: "claude",
    codec: Schema.Array(WorkRow),
    value: works,
    summary: `## Claude's work per session\n\n${workSummary(works)}\n`,
  });
});

/**
 * @hime5 work-metrics.claude-command.claude-command
 * @internal
 */
export const claudeCommand = Command.make("claude", { dir: dirFlag, out: outFlag }, runClaude).pipe(
  Command.withDescription(
    "Prints the tokens, cost and failed tool calls per session from the telemetry that Claude Code exports",
  ),
);

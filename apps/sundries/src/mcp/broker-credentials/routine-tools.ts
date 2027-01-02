import { one, registeredTool, toolSchemaOf, writeHints } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Schema, flow } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

/** @hime5 sundries.broker-credentials.routine-tools.account */
const Account = Schema.NonEmptyString.annotate({
  description: "The owner's name for the Claude account: lowercase letters, digits and hyphens",
});

/** @hime5 sundries.broker-credentials.routine-tools.routine-input */
const RoutineInput = Schema.Struct({
  account: Account,
  triggerId: Schema.NonEmptyString.annotate({ description: "The routine's trig_ id" }),
  token: Schema.NonEmptyString.annotate({
    description: "The routine's API trigger token, sk-ant-oat01-",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.usage-token-input */
const UsageTokenInput = Schema.Struct({
  account: Account,
  token: Schema.NonEmptyString.annotate({
    description: "The account's long-term token from claude setup-token, sk-ant-oat01-",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.routine-output */
const RoutineOutput = Schema.Struct({
  registered: Schema.Boolean.annotate({
    description: "false: a value has a wrong form, and nothing was saved",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.claude-routine */
export type ClaudeRoutine = Readonly<{
  register: (routine: typeof RoutineInput.Type) => Promise<boolean>;
  registerUsageToken: (registration: typeof UsageTokenInput.Type) => Promise<boolean>;
}>;

const registering = (
  register: () => Promise<boolean>,
): Effect.Effect<typeof RoutineOutput.Type, ReturnType<typeof brokerFailed>> =>
  Effect.tryPromise({ try: register, catch: brokerFailed }).pipe(
    Effect.map((registered) => ({ registered })),
  );

const registerRoutineTool = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "register_claude_routine",
      description:
        "Register the claude.ai routine of one account. When claude has something to read on holon, one registered account starts.",
      inputSchema: toolSchemaOf(RoutineInput),
      outputSchema: toolSchemaOf(RoutineOutput),
      annotations: writeHints(),
    },
    (input) => registering(() => routine.register(input)).pipe(runTool({ count: one })),
  );

const registerUsageTokenTool = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "register_claude_usage_token",
      description:
        "Register the long-term token that measures how much of its usage limits one account has left, so that holon starts the account with the most.",
      inputSchema: toolSchemaOf(UsageTokenInput),
      outputSchema: toolSchemaOf(RoutineOutput),
      annotations: writeHints(),
    },
    (input) => registering(() => routine.registerUsageToken(input)).pipe(runTool({ count: one })),
  );

export const registerRoutineTools = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  flow(registerRoutineTool(routine), registerUsageTokenTool(routine));

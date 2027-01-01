import { one, registeredTool, toolSchemaOf, writeHints } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Schema, flow } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

/** @hime5 sundries.broker-credentials.routine-tools.routine-input */
const RoutineInput = Schema.Struct({
  account: Schema.NonEmptyString.annotate({
    description:
      "A short name for the Claude account the routine runs on, in a-z, 0-9 and -. The same name replaces that account's routine; another name adds one",
  }),
  triggerId: Schema.NonEmptyString.annotate({ description: "The routine's trig_ id" }),
  token: Schema.NonEmptyString.annotate({
    description: "The routine's API trigger token, sk-ant-oat01-",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.routine-output */
const RoutineOutput = Schema.Struct({
  registered: Schema.Boolean.annotate({
    description: "false: the account, the id or the token has a wrong form, and nothing was saved",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.answer-input */
const AnswerInput = Schema.Struct({
  account: Schema.NonEmptyString.annotate({
    description: "The account name the routine was registered under",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.answer-output */
const AnswerOutput = Schema.Struct({
  known: Schema.Boolean.annotate({
    description: "false: no routine is registered under this name",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.claude-routine */
export type ClaudeRoutine = Readonly<{
  register: (routine: typeof RoutineInput.Type) => Promise<boolean>;
  answer: (account: string) => Promise<boolean>;
}>;

const registerTool = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "register_claude_routine",
      description:
        "Register a claude.ai routine that starts when claude has something to read on holon. Each Claude account can have one, and one account with usage left is started at a time.",
      inputSchema: toolSchemaOf(RoutineInput),
      outputSchema: toolSchemaOf(RoutineOutput),
      annotations: writeHints(),
    },
    (input) =>
      Effect.tryPromise({ try: () => routine.register(input), catch: brokerFailed }).pipe(
        Effect.map((registered) => ({ registered })),
        runTool({ count: one }),
      ),
  );

const answerTool = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "answer_claude_routine",
      description:
        "Call first in a run that a registered routine started. Without it, another account is started 10 minutes later.",
      inputSchema: toolSchemaOf(AnswerInput),
      outputSchema: toolSchemaOf(AnswerOutput),
      annotations: writeHints(),
    },
    ({ account }) =>
      Effect.tryPromise({ try: () => routine.answer(account), catch: brokerFailed }).pipe(
        Effect.map((known) => ({ known })),
        runTool({ count: one }),
      ),
  );

export const registerRoutineTools = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  flow(registerTool(routine), answerTool(routine));

import { one, registeredTool, toolSchemaOf, writeHints } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Schema } from "effect";

import { brokerFailed, runTool } from "#/api/index.ts";

/** @hime5 sundries.broker-credentials.routine-tools.routine-input */
const RoutineInput = Schema.Struct({
  triggerId: Schema.NonEmptyString.annotate({ description: "The routine's trig_ id" }),
  token: Schema.NonEmptyString.annotate({
    description: "The routine's API trigger token, sk-ant-oat01-",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.routine-output */
const RoutineOutput = Schema.Struct({
  registered: Schema.Boolean.annotate({
    description: "false: the id or the token has a wrong form, and nothing was saved",
  }),
});

/** @hime5 sundries.broker-credentials.routine-tools.claude-routine */
export type ClaudeRoutine = Readonly<{
  register: (routine: typeof RoutineInput.Type) => Promise<boolean>;
}>;

export const registerRoutineTools = (routine: ClaudeRoutine): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "register_claude_routine",
      description:
        "Register the claude.ai routine that starts when claude has something to read on holon.",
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

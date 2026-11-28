import {
  READ_ONLY,
  WRITE,
  one,
  clientOf,
  registeredTool,
  toolSchemaOf,
} from "@masseater.dev/mcp-tool-call";
import { Effect, Option, pipe } from "effect";

import { runTool } from "#/shared/api/index.ts";

import { ListInput, RoutineInput, SendInput } from "./claude-request-input.ts";
import { RepliesOutput, RoutineOutput, SendOutput } from "./claude-request-output.ts";
import { listed } from "./claude-requests.ts";
import { registerRoutine } from "./claude-routine.ts";
import { provideRequests, requestsOf } from "./request-services.ts";
import type { Provide, Register, RequestBindings } from "./request-services.ts";
import { registerScheduleTools } from "./schedule-tools.ts";
import { sendOrRun } from "./send-request.ts";

const registerSend = (provide: Provide): Register =>
  registeredTool(
    {
      name: "send_to_claude",
      description:
        "Send a request to the owner's Claude Code project, which does it and replies. Give text, or a schedule id to run that schedule now.",
      inputSchema: toolSchemaOf(SendInput),
      outputSchema: toolSchemaOf(SendOutput),
      annotations: WRITE,
    },
    (input, ctx) =>
      sendOrRun({ input, sender: clientOf(ctx) }).pipe(provide, runTool({ count: one })),
  );

const registerList = (provide: Provide): Register =>
  registeredTool(
    {
      name: "list_claude_replies",
      description: "List requests sent with send_to_claude with their threads and replies.",
      inputSchema: toolSchemaOf(ListInput),
      outputSchema: toolSchemaOf(RepliesOutput),
      annotations: READ_ONLY,
    },
    (input) =>
      listed({
        from: Option.fromNullishOr(input.after),
        schedule: Option.fromNullishOr(input.schedule),
      }).pipe(
        Effect.map(requestsOf),
        provide,
        runTool({ count: ({ requests }) => requests.length }),
      ),
  );

const registerRoutineTool = (provide: Provide): Register =>
  registeredTool(
    {
      name: "register_claude_routine",
      description: "Register the claude.ai routine that wakes the project for send_to_claude.",
      inputSchema: toolSchemaOf(RoutineInput),
      outputSchema: toolSchemaOf(RoutineOutput),
      annotations: WRITE,
    },
    (input) => registerRoutine(input).pipe(provide, runTool({ count: one })),
  );

export const registerClaudeRequestTools =
  (bindings: RequestBindings): Register =>
  (server) => {
    const provide: Provide = provideRequests(bindings);
    return pipe(
      server,
      registerSend(provide),
      registerList(provide),
      registerScheduleTools(provide),
      registerRoutineTool(provide),
    );
  };

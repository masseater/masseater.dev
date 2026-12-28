import {
  readOnlyHints,
  writeHints,
  one,
  clientOf,
  principalOf,
  registeredTool,
  toolSchemaOf,
} from "@masseater.dev/mcp-tool-call";
import { Effect, Option, pipe } from "effect";

import { runTool } from "#/api/index.ts";
import {
  listed,
  provideRequests,
  registerRoutine,
  requestsOf,
  unregisterRoutine,
} from "#/claude-request/index.ts";
import type { Provide, Register, RequestBindings } from "#/claude-request/index.ts";

import { ListInput, RoutineInput, SendInput, UnregisterInput } from "./claude-request-input.ts";
import {
  RepliesOutput,
  RoutineOutput,
  SendOutput,
  UnregisterOutput,
} from "./claude-request-output.ts";
import { sendText } from "./send-request.ts";

const registerSend = (provide: Provide): Register =>
  registeredTool(
    {
      name: "send_to_claude",
      description: "Send a request to the owner's Claude Code project, which does it and replies.",
      inputSchema: toolSchemaOf(SendInput),
      outputSchema: toolSchemaOf(SendOutput),
      annotations: writeHints(),
    },
    (input, ctx) =>
      sendText({ input, caller: { principal: principalOf(ctx), client: clientOf(ctx) } }).pipe(
        provide,
        runTool({ count: one }),
      ),
  );

const registerList = (provide: Provide): Register =>
  registeredTool(
    {
      name: "list_claude_replies",
      description: "List requests sent with send_to_claude with their threads and replies.",
      inputSchema: toolSchemaOf(ListInput),
      outputSchema: toolSchemaOf(RepliesOutput),
      annotations: readOnlyHints(),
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
      annotations: writeHints(),
    },
    (input) => registerRoutine(input).pipe(provide, runTool({ count: one })),
  );

const registerUnregisterRoutineTool = (provide: Provide): Register =>
  registeredTool(
    {
      name: "unregister_claude_routine",
      description:
        "Remove a claude.ai routine registered with register_claude_routine. Omit project for the unnamed one.",
      inputSchema: toolSchemaOf(UnregisterInput),
      outputSchema: toolSchemaOf(UnregisterOutput),
      annotations: writeHints(),
    },
    (input) =>
      unregisterRoutine(Option.fromNullishOr(input.project)).pipe(provide, runTool({ count: one })),
  );

export const registerClaudeRequestTools =
  (bindings: RequestBindings): Register =>
  (server) => {
    const provide: Provide = provideRequests(bindings);
    return pipe(
      server,
      registerSend(provide),
      registerList(provide),
      registerRoutineTool(provide),
      registerUnregisterRoutineTool(provide),
    );
  };

import { WRITE, one, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Effect, Option, pipe } from "effect";

import { runTool } from "#/shared/api/index.ts";

import { ReplyInput, TakeInput } from "./claude-request-input.ts";
import { ReplyOutput, TakenOutput } from "./claude-request-output.ts";
import { answer, take } from "./claude-requests.ts";
import { provideRequests, requestsOf } from "./request-services.ts";
import type { Provide, Register, RequestBindings } from "./request-services.ts";

const registerTake = (provide: Provide): Register =>
  registeredTool(
    {
      name: "take_claude_requests",
      description:
        "Claim every untaken request for your claude.ai project, oldest first, then answer each with reply_to_request.",
      inputSchema: toolSchemaOf(TakeInput),
      outputSchema: toolSchemaOf(TakenOutput),
      annotations: WRITE,
    },
    (input) =>
      take(Option.fromNullishOr(input.project)).pipe(
        Effect.map(requestsOf),
        provide,
        runTool({ count: ({ requests }) => requests.length }),
      ),
  );

const registerReply = (provide: Provide): Register =>
  registeredTool(
    {
      name: "reply_to_request",
      description: "Answer a request from take_claude_requests.",
      inputSchema: toolSchemaOf(ReplyInput),
      outputSchema: toolSchemaOf(ReplyOutput),
      annotations: WRITE,
    },
    (input) => answer(input).pipe(provide, runTool({ count: one })),
  );

export const registerRoutineTools =
  (bindings: RequestBindings): Register =>
  (server) => {
    const provide: Provide = provideRequests(bindings);
    return pipe(server, registerTake(provide), registerReply(provide));
  };

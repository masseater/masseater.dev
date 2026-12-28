import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Effect, Option } from "effect";

import { enqueue, wakeIfDue } from "#/claude-request/index.ts";
import type { DeclaredCaller, NewRequest, Services, Woken } from "#/claude-request/index.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 holon-mcp.send-request.sent */
export type Sent = Effect.Effect<Readonly<{ id: number; woke: Woken }>, UpstreamFailed, Services>;

export const sendRequest = (request: NewRequest): Sent =>
  Effect.zipWith(enqueue(request), wakeIfDue(request.project), ({ id }, woke) => ({ id, woke }));

/** @hime5 holon-mcp.send-request.send-args */
export type SendArgs = Readonly<{ text: string; from: string; project?: string }>;

/** @hime5 holon-mcp.send-request.caller */
export type Caller = Readonly<{ principal: string; client: string }>;

const declaredBy = (input: SendArgs, { client }: Caller): DeclaredCaller => ({
  client,
  from: input.from,
});

export const sendText = ({ input, caller }: Readonly<{ input: SendArgs; caller: Caller }>): Sent =>
  sendRequest({
    text: input.text,
    sender: caller.principal,
    declared: Option.some(declaredBy(input, caller)),
    project: Option.fromNullishOr(input.project),
    scheduleId: Option.none(),
    slot: Option.none(),
  });

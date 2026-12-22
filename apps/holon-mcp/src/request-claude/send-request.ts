import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Effect, Option } from "effect";

import { enqueue, wakeIfDue } from "#/claude-request/index.ts";
import type { NewRequest, Services, Woken } from "#/claude-request/index.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 holon-mcp.send-request.sent */
export type Sent = Effect.Effect<Readonly<{ id: number; woke: Woken }>, UpstreamFailed, Services>;

export const sendRequest = (request: NewRequest): Sent =>
  Effect.zipWith(enqueue(request), wakeIfDue(request.project), ({ id }, woke) => ({ id, woke }));

/** @hime5 holon-mcp.send-request.send-args */
export type SendArgs = Readonly<{ text: string; project?: string }>;

export const sendText = ({ input, sender }: Readonly<{ input: SendArgs; sender: string }>): Sent =>
  sendRequest({
    text: input.text,
    sender,
    project: Option.fromNullishOr(input.project),
    scheduleId: Option.none(),
    slot: Option.none(),
  });
